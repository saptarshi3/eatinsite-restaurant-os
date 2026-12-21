import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';

const { post, resetLive, clearSession, clearLocalCart } = vi.hoisted(() => ({
  post: vi.fn(), resetLive: vi.fn(), clearSession: vi.fn(), clearLocalCart: vi.fn(),
}));
const queryClient = new QueryClient();
vi.mock('openapi-fetch', () => ({ default: () => ({ use: vi.fn(), POST: post }) }));
vi.mock('@/store/useProductStore', () => ({ resetLive }));
vi.mock('@/features/qr-ordering/app/queryClient', () => ({ queryClient }));
vi.mock('@/features/qr-ordering/store/sessionStore', () => ({ useSessionStore: { getState: () => ({ clearSession }) } }));
vi.mock('@/features/qr-ordering/store/cartStore', () => ({ useCartStore: { getState: () => ({ clearLocalCart }) } }));

import { logout, useAuth } from './client';

describe('client sign-out boundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('sessionStorage', { removeItem: vi.fn() });
    useAuth.setState({ token: 'synthetic-access', user: { userId: 'staff' }, restoring: false, mode: 'live' });
    queryClient.setQueryData(['staff-only'], { name: 'synthetic' });
  });

  it('clears auth and cached data after confirmed current-device logout', async () => {
    post.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    expect(await logout()).toEqual({ ok: true });
    expect(post).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ params: { query: { all: false } } }));
    expect(useAuth.getState().token).toBeNull();
    expect(useAuth.getState().user).toBeNull();
    expect(queryClient.getQueryData(['staff-only'])).toBeUndefined();
    expect(resetLive).toHaveBeenCalledOnce();
    expect(clearSession).toHaveBeenCalledOnce();
    expect(clearLocalCart).toHaveBeenCalledOnce();
  });

  it('keeps the existing auth and cache if logout is unconfirmed', async () => {
    post.mockRejectedValue(new Error('network unavailable'));
    expect(await logout()).toMatchObject({ ok: false });
    expect(useAuth.getState().token).toBe('synthetic-access');
    expect(queryClient.getQueryData(['staff-only'])).toEqual({ name: 'synthetic' });
    expect(resetLive).not.toHaveBeenCalled();
  });
});
