import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { useQueryClient } from '@tanstack/react-query';

vi.mock('react-router-dom', () => ({
  Routes: () => { useQueryClient(); return <span>Shared query client ready</span>; },
  Route: () => null, Navigate: () => null, useLocation: () => ({pathname:'/owner/dashboard'}), useParams: () => ({}),
}));
vi.mock('@/api/client', () => ({ useAuth: (selector: (state: {mode:string}) => unknown) => selector({mode:'live'}) }));
vi.mock('@/components/common/LiveSession', () => ({ StaffGate: () => null, AssignedTableGate: () => null, DeferredLive: () => null }));
vi.mock('@/layouts/OwnerLayout', () => ({ default: () => null }));
vi.mock('@/features/qr-ordering/app/AppShell', () => ({ AppShell: () => null }));
vi.mock('@/pages/auth/NotFound', () => ({default: () => null}));
import App from './App';

describe('shared application queries', () => {
  it('provides the existing query client to staff routes as well as QR routes', () => {
    expect(renderToStaticMarkup(<App/>)).toContain('Shared query client ready');
  });
});
