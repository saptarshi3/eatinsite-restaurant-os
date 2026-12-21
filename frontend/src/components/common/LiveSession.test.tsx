import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it, vi } from 'vitest';

const { auth } = vi.hoisted(() => ({ auth: { mode: 'live', restoring: false, user: null as null | { role: string } } }));
vi.mock('@/api/client', () => ({ useAuth: () => auth }));
vi.mock('@/features/phase2/realtime', () => ({}));
vi.mock('@/store/useProductStore', () => ({}));
import { StaffGate } from './LiveSession';

function render() {
  return renderToStaticMarkup(<StaticRouter location="/owner"><StaffGate admin><span>protected content</span></StaffGate></StaticRouter>);
}

describe('staff route guard', () => {
  it('hides protected content before authentication', () => {
    auth.user = null;
    auth.restoring = true;
    expect(render()).toContain('Checking staff session');
    auth.restoring = false;
    expect(render()).not.toContain('protected content');
  });

  it('allows an owner and denies a waiter on an admin route', () => {
    auth.user = { role: 'OWNER' };
    expect(render()).toContain('protected content');
    auth.user = { role: 'WAITER' };
    expect(render()).not.toContain('protected content');
  });
});
