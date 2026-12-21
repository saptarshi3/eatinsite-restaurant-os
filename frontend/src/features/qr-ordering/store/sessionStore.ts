/**
 * Memory-only Zustand store owning the active guest QR session, credential token, restaurant
 * branding, and transient session-expiry / isolation modal state.
 *
 * Guest session tokens are never persisted to `localStorage` or `sessionStorage`; only theme
 * preference is retained across reloads.
 */
import { create } from 'zustand';
import { isMockModeEnabled } from '../lib/env';
import { isIssuedGuestCredential } from '../api/liveContract';
import { useCartStore } from './cartStore';
import { applyRestaurantBranding, applyThemeMode, DEFAULT_BRANDING } from '@/features/qr-ordering/lib/branding';
import type {
  EntryResponse,
  RestaurantBranding,
  SessionInfo,
  SessionStatus,
  ThemeMode,
} from '@/features/qr-ordering/types/api';

export interface SessionState {
  token: string | null;
  qrToken: string | null;
  sessionId: string | null;
  tableId: string | null;
  tableLabel: string | null;
  restaurantId: string | null;
  branding: RestaurantBranding;
  sessionStatus: SessionStatus | null;
  joinCode: string | null;
  themeMode: ThemeMode;
  browseOnly: boolean;

  // Transient UI modal states (not persisted)
  expiredModalOpen: boolean;
  isolationErrorOpen: boolean;

  setThemeMode: (mode: ThemeMode) => void;
  setSessionStatus: (status: SessionStatus) => void;
  setJoinCode: (joinCode: string | null) => void;
  enterBrowseMode: () => void;
  exitBrowseMode: () => void;
  applyEntryData: (data: EntryResponse | SessionInfo, explicitToken?: string) => void;
  openExpiredModal: () => void;
  closeExpiredModal: () => void;
  openIsolationError: () => void;
  closeIsolationError: () => void;
  resetForTableChange: () => void;
  clearSession: () => void;
}

function isEntryResponse(data: EntryResponse | SessionInfo): data is EntryResponse {
  return 'joinRequired' in data;
}

function initialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('table-qr-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch { /* Storage is optional. */ }
  return 'system';
}

export function purgeLegacyQrSession() {
  if (typeof window === 'undefined') return;
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try { window[name].removeItem('table-qr-session'); } catch { /* Storage is optional. */ }
  }
}

purgeLegacyQrSession();

export const useSessionStore = create<SessionState>()((set, get) => ({
      token: null,
      qrToken: null,
      sessionId: null,
      tableId: null,
      tableLabel: null,
      restaurantId: null,
      branding: DEFAULT_BRANDING,
      sessionStatus: null,
      joinCode: null,
      themeMode: initialTheme(),
      browseOnly: false,

      expiredModalOpen: false,
      isolationErrorOpen: false,

      setThemeMode: (mode) => {
        applyThemeMode(mode);
        try {
          window.localStorage.setItem('table-qr-theme', mode);
        } catch {
          // ignore storage restrictions
        }
        set({ themeMode: mode });
      },

      setSessionStatus: (status) => {
        set({ sessionStatus: status });
      },

      setJoinCode: (joinCode) => {
        set({ joinCode });
      },

      enterBrowseMode: () => {
        if (!isMockModeEnabled()) return;
        set({ browseOnly: true, expiredModalOpen: false, isolationErrorOpen: false });
      },

      exitBrowseMode: () => {
        set({ browseOnly: false });
      },

      applyEntryData: (data, explicitToken) => {
        const current = get();
        const incoming = isEntryResponse(data) ? data.session : data;
        if (incoming && (incoming.sessionId !== current.sessionId || incoming.tableId !== current.tableId)) {
          useCartStore.setState({ localCart: {items:[],itemCount:0,subtotal:0}, idempotencyKey: null, pendingSubmission:null, externalUpdateNotice:null });
        }
        if (isEntryResponse(data)) {
          if (!isMockModeEnabled() && (!data.valid || data.joinRequired || !data.session || !isIssuedGuestCredential(data.token) || data.token === data.qrToken)) {
            current.clearSession();
            return;
          }
          const nextSession = data.session;
          const nextBranding = nextSession?.branding ?? data.branding ?? current.branding;
          applyRestaurantBranding(nextBranding);

          set({
            token: data.valid && !data.joinRequired ? data.token ?? (isMockModeEnabled() ? explicitToken : undefined) ?? null : null,
            qrToken: data.qrToken ?? current.qrToken,
            sessionId: nextSession?.sessionId ?? current.sessionId,
            tableId: nextSession?.tableId ?? current.tableId,
            tableLabel: nextSession?.tableLabel ?? data.tableLabel ?? current.tableLabel,
            restaurantId: nextSession?.restaurantId ?? current.restaurantId,
            branding: nextBranding,
            sessionStatus: nextSession?.status ?? current.sessionStatus,
            joinCode: nextSession?.joinCode ?? current.joinCode,
            browseOnly: false,
            expiredModalOpen: false,
            isolationErrorOpen: false,
          });
          return;
        }

        if (!isMockModeEnabled() && !isIssuedGuestCredential(current.token)) { current.clearSession(); return; }
        const nextBranding = data.branding ?? current.branding;
        applyRestaurantBranding(nextBranding);

        set({
          token: isMockModeEnabled() ? explicitToken ?? current.token : current.token,
          sessionId: data.sessionId,
          tableId: data.tableId,
          tableLabel: data.tableLabel,
          restaurantId: data.restaurantId,
          branding: nextBranding,
          sessionStatus: data.status,
          joinCode: data.joinCode ?? current.joinCode,
          browseOnly: false,
          expiredModalOpen: false,
          isolationErrorOpen: false,
        });
      },

      openExpiredModal: () => set({ expiredModalOpen: true }),
      closeExpiredModal: () => set({ expiredModalOpen: false }),

      openIsolationError: () => set({ isolationErrorOpen: true }),
      closeIsolationError: () => set({ isolationErrorOpen: false }),

      resetForTableChange: () => {
        useCartStore.setState({ localCart: {items:[],itemCount:0,subtotal:0}, idempotencyKey: null, pendingSubmission:null, externalUpdateNotice:null });
        applyRestaurantBranding(DEFAULT_BRANDING);
        purgeLegacyQrSession();
        set({
          token: null,
          qrToken: null,
          sessionId: null,
          tableId: null,
          tableLabel: null,
          restaurantId: null,
          branding: DEFAULT_BRANDING,
          sessionStatus: null,
          joinCode: null,
          browseOnly: false,
          expiredModalOpen: false,
          isolationErrorOpen: false,
        });
      },

      clearSession: () => {
        get().resetForTableChange();
      },
}));

// A QR session is a memory-only credential boundary; reload requires a new entry.
if (typeof window !== 'undefined') {
  applyThemeMode(useSessionStore.getState().themeMode);
  applyRestaurantBranding(DEFAULT_BRANDING);
  window.addEventListener?.('pagehide', () => useSessionStore.getState().clearSession());
}
