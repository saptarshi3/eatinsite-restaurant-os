/**
 * Singleton native WebSocket/STOMP manager for the guest QR ordering experience.
 *
 * Authenticates via `X-Session-Token`, subscribes only to the active guest session topic and its
 * restaurant menu topic, handles exponential-backoff reconnection, and triggers TanStack Query
 * invalidations rather than applying untrusted client-side mutations.
 */
import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';
import type { QueryClient } from '@tanstack/react-query';
import { webSocketEventSchema } from '@/features/qr-ordering/api/schemas';
import { API_BASE_URL, isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { isIssuedGuestCredential } from '../api/liveContract';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { WebSocketEvent } from '@/features/qr-ordering/types/api';

type EventListener = (event: WebSocketEvent) => void;

const BASE_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 15000;
const POLLING_FALLBACK_THRESHOLD = 2;

function resolveWsUrl(): string {
  const explicit = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
  const url=new URL(explicit || (API_BASE_URL ? `${API_BASE_URL}/ws` : '/ws'),typeof window==='undefined'?'http://localhost':window.location.origin);
  url.protocol=url.protocol==='https:'||url.protocol==='wss:'?'wss:':'ws:';
  return url.toString();
}

class SessionWebSocketManager {
  private client: Client | null = null;
  private subscription: StompSubscription | null = null;
  private menuSubscription: StompSubscription | null = null;
  private activeSessionId: string | null = null;
  private activeToken: string | null = null;
  private queryClient: QueryClient | null = null;
  private listeners = new Set<EventListener>();
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private manualDisconnect = false;

  setQueryClient(client: QueryClient): void {
    this.queryClient = client;
  }

  subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  connect(sessionId: string, token?: string | null): void {
    if (!sessionId) return;
    const normalizedToken = token ?? useSessionStore.getState().token;
    if (!isMockModeEnabled() && !isIssuedGuestCredential(normalizedToken)) return;

    if (
      this.client?.active &&
      this.activeSessionId === sessionId &&
      this.activeToken === normalizedToken
    ) {
      return;
    }

    this.disconnect();
    this.manualDisconnect = false;
    this.activeSessionId = sessionId;
    this.activeToken = normalizedToken;
    this.reconnectAttempts = 0;

    if(isMockModeEnabled()) useUiStore.getState().setWsStatus('connected');
    else this.createAndActivateClient();
  }

  emitSimulatedEvent(event: WebSocketEvent): void {
    if (!this.activeSessionId || event.sessionId !== this.activeSessionId) return;
    this.dispatchEventEffects(event);
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    try { this.menuSubscription?.unsubscribe(); } catch { /* Already closed. */ }
    this.menuSubscription=null;

    if (this.subscription) {
      try {
        this.subscription.unsubscribe();
      } catch {
        // Ignore unsubscribe error during teardown
      }
      this.subscription = null;
    }

    if (this.client) {
      const target = this.client;
      this.client = null;
      void target.deactivate();
    }

    this.activeSessionId = null;
    this.activeToken = null;
    useUiStore.getState().setWsStatus('disconnected');
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private createAndActivateClient(): void {
    if (!this.activeSessionId || this.manualDisconnect) return;

    const wsUrl = resolveWsUrl();
    const uiStore = useUiStore.getState();
    uiStore.setWsStatus(this.reconnectAttempts === 0 ? 'connecting' : 'reconnecting');

    const connectHeaders: Record<string, string> = {};
    if (this.activeToken) {
      connectHeaders['X-Session-Token'] = this.activeToken;
    }

    const client = new Client({
      brokerURL: wsUrl,
      connectHeaders,
      // We manage exponential backoff explicitly so we can switch to polling fallback
      reconnectDelay: 0,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      connectionTimeout:8000,
      discardWebsocketOnCommFailure:true,
      onConnect: () => {
        if(this.client!==client || this.manualDisconnect)return;
        this.reconnectAttempts = 0;
        useUiStore.getState().setWsStatus('connected');
        this.subscribeToSessionTopic(client);
        // Resync queries immediately on reconnect to heal missed events
        this.invalidateCoreSessionQueries();
      },
      onStompError: () => {
        if(this.client===client) this.scheduleReconnect();
      },
      onWebSocketClose: () => {
        if (!this.manualDisconnect && this.client===client) {
          this.scheduleReconnect();
        }
      },
      onWebSocketError: () => {
        if (!this.manualDisconnect && this.client===client) {
          this.scheduleReconnect();
        }
      },
    });

    this.client = client;
    client.activate();
  }

  private subscribeToSessionTopic(client: Client): void {
    if (!this.activeSessionId) return;
    if (this.subscription) {
      try {
        this.subscription.unsubscribe();
      } catch {
        // Ignore stale subscription error
      }
    }

    const topic = `/topic/session.${this.activeSessionId}`;
    this.subscription = client.subscribe(topic, (message: IMessage) => {
      this.handleIncomingMessage(message);
    });
    const restaurant=useSessionStore.getState().restaurantId;
    if(restaurant)this.menuSubscription=client.subscribe(`/topic/restaurant.${restaurant}.menu`,()=>{
      void this.queryClient?.invalidateQueries({queryKey:['menu']});
      void this.queryClient?.invalidateQueries({queryKey:['cart']});
      void this.queryClient?.invalidateQueries({queryKey:['order-quote']});
    });
  }

  private scheduleReconnect(): void {
    if (this.manualDisconnect || !this.activeSessionId) return;
    if (this.reconnectTimer !== null) return;

    this.reconnectAttempts += 1;
    const ui = useUiStore.getState();
    if (this.reconnectAttempts >= POLLING_FALLBACK_THRESHOLD) {
      ui.setWsStatus('polling');
    } else {
      ui.setWsStatus('reconnecting');
    }

    const delay = Math.min(
      MAX_RECONNECT_MS,
      BASE_RECONNECT_MS * Math.pow(2, this.reconnectAttempts - 1),
    );
    const jitter = Math.floor(Math.random() * 250);

    if (this.client) {
      const stale = this.client;
      this.client = null;
      void stale.deactivate();
    }

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualDisconnect && useUiStore.getState().isOnline) {
        this.createAndActivateClient();
      }
    }, delay + jitter);
  }

  private handleIncomingMessage(message: IMessage): void {
    if (!message.body) return;
    try {
      const raw: unknown = JSON.parse(message.body);
      // Server events intentionally carry resource IDs, not browser DTOs or sensitive records.
      if(!isMockModeEnabled()){
        if(!raw || typeof raw!=='object' || !this.activeSessionId)return;
        this.invalidateCoreSessionQueries();
        void this.queryClient?.invalidateQueries({queryKey:['payment-status']});
        return;
      }
      const parsed = webSocketEventSchema.safeParse(raw);
      if (!parsed.success) return;

      const event = parsed.data as WebSocketEvent;
      this.dispatchEventEffects(event);
      for (const listener of this.listeners) {
        listener(event);
      }
    } catch {
      // Ignore malformed payloads
    }
  }

  private dispatchEventEffects(event: WebSocketEvent): void {
    const qc = this.queryClient;

    switch (event.type) {
      case 'SESSION_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['session'] });
        break;
      case 'CART_UPDATED':
        useCartStore.getState().markExternalUpdate();
        void qc?.invalidateQueries({ queryKey: ['cart'] });
        break;
      case 'ORDER_CREATED':
      case 'ORDER_STATUS_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['orders'] });
        void qc?.invalidateQueries({ queryKey: ['bill'] });
        break;
      case 'SERVICE_REQUEST_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['service-requests'] });
        break;
      case 'BILL_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['bill'] });
        void qc?.invalidateQueries({ queryKey: ['session'] });
        break;
      case 'PAYMENT_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['payment-status'] });
        void qc?.invalidateQueries({ queryKey: ['bill'] });
        void qc?.invalidateQueries({ queryKey: ['session'] });
        break;
      case 'MENU_UPDATED':
        void qc?.invalidateQueries({ queryKey: ['menu'] });
        break;
    }
  }

  private invalidateCoreSessionQueries(): void {
    const qc = this.queryClient;
    if (!qc) return;
    void qc.invalidateQueries({ queryKey: ['session'] });
    void qc.invalidateQueries({ queryKey: ['cart'] });
    void qc.invalidateQueries({ queryKey: ['orders'] });
    void qc.invalidateQueries({ queryKey: ['bill'] });
    void qc.invalidateQueries({ queryKey: ['service-requests'] });
  }
}

export const wsManager = new SessionWebSocketManager();
