import { matchPath } from 'react-router-dom';

const HIDDEN_NAV_ROUTE_PATTERNS = [
  '/qr/item/:id',
  '/qr/review',
  '/qr/t/:token',
  '/qr/:restaurantSlug/:tableToken',
  '/qr/payment/status',
  '/qr/__preview',
];

export function isBottomNavHidden(pathname: string): boolean {
  return HIDDEN_NAV_ROUTE_PATTERNS.some((pattern) =>
    Boolean(matchPath({ path: pattern, end: false }, pathname)),
  );
}
