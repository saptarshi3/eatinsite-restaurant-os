import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveTableToken, joinTableSession, getSessionInfo, getSessionMenu, getSessionJoinCode, getCart } from './endpoints';
import { useSessionStore } from '../store/sessionStore';

const state = { id: 'visit-1', restaurantId: 'restaurant-1', restaurantName: 'Synthetic Bistro', tableId: 'table-1', tableNumber: 42, status: 'BROWSING', partySize: 2, canOrder: true, paymentEnabled: false };
const item = { id: 'dish-1', categoryId: 'cat-1', name: 'Synthetic Soup', description: 'Fresh', pricePaise: 12345, taxRateBp: 500, vegType: 'VEG', spiceLevel: 1, allergens: 'milk, nuts', prepMinutes: 12, available: false, sortOrder: 1 };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCKS', 'false');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  useSessionStore.getState().clearSession();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('live QR contract', () => {
  it('maps a scanned table without confusing the printed code and guest credential', async () => {
    fetchMock.mockResolvedValueOnce(json({ outcome: 'CREATED', guestToken: 'test.header.signature', session: state }));
    const entry = await resolveTableToken('printed-code');
    expect(entry).toMatchObject({ valid: true, joinRequired: false, token: 'test.header.signature', session: { sessionId: 'visit-1', tableLabel: '42', branding: { name: 'Synthetic Bistro' } } });
    useSessionStore.getState().applyEntryData(entry, entry.token);
    expect(useSessionStore.getState().token).toBe('test.header.signature');
    expect(useSessionStore.getState().qrToken).toBe('printed-code');
  });

  it('requires a join for an occupied session without issuing a guest credential', async () => {
    fetchMock.mockResolvedValueOnce(json({ outcome: 'JOIN_CODE_REQUIRED', guestToken: null, session: null }));
    expect(await resolveTableToken('printed-code')).toMatchObject({ valid: true, joinRequired: true });
    expect(useSessionStore.getState().token).toBeNull();
  });

  it.each([null, 'printed-code', 'malformed credential'])('rejects an unusable credential returned by the server (%s)', async guestToken => {
    fetchMock.mockResolvedValueOnce(json({ outcome: 'CREATED', guestToken, session: state }));
    await expect(resolveTableToken('printed-code')).rejects.toThrow();
    expect(useSessionStore.getState().token).toBeNull();
  });

  it('keeps the printed QR path encoded as one segment', async () => {
    fetchMock.mockResolvedValueOnce(json({ outcome: 'JOIN_CODE_REQUIRED' }));
    await resolveTableToken('synthetic/qr + code');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/public/t/synthetic%2Fqr%20%2B%20code');
  });

  it('uses the documented join body and maps the resulting session', async () => {
    fetchMock.mockResolvedValueOnce(json({ outcome: 'JOINED', guestToken: 'test.header.signature', session: { ...state, status: 'OCCUPIED' } }));
    const entry = await joinTableSession('printed-code', { joinCode: 'ABC234' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ code: 'ABC234' });
    expect(entry.session?.status).toBe('OCCUPIED');
  });

  it('uses X-Session-Token and displays exact rupee prices and availability', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json([{ id: 'cat-1', name: 'Mains', active: true, sortOrder: 0, items: [item] }]));
    const menu = await getSessionMenu();
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ 'X-Session-Token': 'test.header.signature' });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
    expect(menu.categories[0].items[0]).toMatchObject({ price: 123.45, available: false, soldOut: true, dietary: 'VEG', allergens: ['milk', 'nuts'] });
  });

  it('reads the backend session and join code shapes', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json({ code: 'ABC234' }));
    expect((await getSessionInfo()).sessionId).toBe('visit-1');
    expect(await getSessionJoinCode()).toEqual({ joinCode: 'ABC234' });
  });

  it('does not fall back to public or mocked menu data on a live failure', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json({ code: 'MISSING', detail: 'Menu unavailable' }, 404));
    await expect(getSessionMenu()).rejects.toMatchObject({ model: { status: 404 } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the rejected session credential and opens expired-session feedback', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json({ code: 'BAD_GUEST_TOKEN', detail: 'Session expired' }, 401));
    await expect(getSessionMenu()).rejects.toMatchObject({ model: { status: 401 } });
    expect(useSessionStore.getState()).toMatchObject({ token: null, sessionId: null, expiredModalOpen: true });
  });

  it('keeps a newer session when an earlier menu request fails late', async () => {
    useSessionStore.setState({ token: 'old.header.signature', sessionId: 'visit-1' });
    let respond!: (response: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>(resolve => { respond = resolve; }));
    const request = getSessionMenu();
    useSessionStore.setState({ token: 'new.header.signature', sessionId: 'visit-2' });
    respond(json({ code: 'BAD_GUEST_TOKEN', detail: 'Expired' }, 401));
    await expect(request).rejects.toMatchObject({ name:'AbortError' });
    expect(useSessionStore.getState()).toMatchObject({ token: 'new.header.signature', sessionId: 'visit-2', expiredModalOpen: false });
  });

  it('requires an issued guest credential for the live cart', async () => {
    await expect(getCart()).rejects.toMatchObject({ model: { code: 'GUEST_SESSION_REQUIRED' } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not request a live menu with missing or malformed credentials', async () => {
    await expect(getSessionMenu()).rejects.toMatchObject({ model: { code: 'GUEST_SESSION_REQUIRED' } });
    useSessionStore.setState({ token: 'malformed' });
    await expect(getSessionMenu()).rejects.toMatchObject({ model: { code: 'GUEST_SESSION_REQUIRED' } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(useSessionStore.getState().token).toBeNull();
  });

  it('keeps only active categories and their own dishes, using safe image fallbacks', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json([{ id: 'cat-1', name: 'Mains', active: true, sortOrder: 0, items: [{ ...item, imageUrl: 'javascript:invalid' }, { ...item, id: 'unrelated', categoryId: 'other' }] }, { id: 'hidden', name: 'Inactive', active: false, sortOrder: 1, items: [] }]));
    const menu = await getSessionMenu();
    expect(menu.categories).toHaveLength(1);
    expect(menu.categories[0].items).toHaveLength(1);
    expect(menu.categories[0].items[0].imageUrl).toBeUndefined();
  });

  it('accepts an empty authenticated menu', async () => {
    useSessionStore.setState({ token: 'test.header.signature', sessionId: 'visit-1' });
    fetchMock.mockResolvedValueOnce(json([]));
    expect(await getSessionMenu()).toEqual({ categories: [] });
  });
});
