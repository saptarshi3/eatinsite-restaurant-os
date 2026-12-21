import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { connect, setIsOnline, effects } = vi.hoisted(() => ({ connect: vi.fn(), setIsOnline: vi.fn(), effects: [] as Array<() => void> }));
vi.mock('react', async importOriginal => ({ ...await importOriginal<typeof import('react')>(), useEffect: (effect: () => void | (() => void)) => { const cleanup = effect(); if (cleanup) effects.push(cleanup); } }));
vi.mock('@/features/qr-ordering/lib/wsManager', () => ({ wsManager: { connect } }));
vi.mock('@/features/qr-ordering/store/sessionStore', () => ({ useSessionStore: { getState: () => ({ sessionId: 'fixture-session', token: 'synthetic-guest' }) } }));
vi.mock('@/features/qr-ordering/store/uiStore', () => ({ useUiStore: (selector: (value: { isOnline: boolean; setIsOnline: typeof setIsOnline }) => unknown) => selector({ isOnline: true, setIsOnline }) }));

import { useOnlineStatus } from './useOnlineStatus';

describe('browser connectivity events during F.1B', () => {
  let events: EventTarget;
  beforeEach(() => {
    events = new EventTarget();
    vi.stubGlobal('window', events);
    vi.stubGlobal('navigator', { onLine: true });
    vi.clearAllMocks();
  });
  afterEach(() => { effects.splice(0).forEach(fn => fn()); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('updates the indicator and reconnects the shared guest manager in live mode', () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    useOnlineStatus();
    events.dispatchEvent(new Event('offline'));
    expect(setIsOnline).toHaveBeenLastCalledWith(false);
    events.dispatchEvent(new Event('online'));
    expect(setIsOnline).toHaveBeenLastCalledWith(true);
    expect(connect).toHaveBeenCalledWith('fixture-session', 'synthetic-guest');
  });

  it('keeps the mock reconnect behavior when explicitly selected', () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    useOnlineStatus();
    events.dispatchEvent(new Event('online'));
    expect(setIsOnline).toHaveBeenLastCalledWith(true);
    expect(connect).toHaveBeenCalledWith('fixture-session', 'synthetic-guest');
  });
});
