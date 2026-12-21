import { motion } from 'framer-motion';
import { BookOpen, Home, Receipt, Utensils } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { isBottomNavHidden } from '@/features/qr-ordering/components/layout/navVisibility';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/qr', label: 'Home', icon: Home, end: true },
  { to: '/qr/menu', label: 'Menu', icon: BookOpen },
  { to: '/qr/orders', label: 'Orders', icon: Utensils },
  { to: '/qr/bill', label: 'Bill', icon: Receipt },
];

export function BottomNav() {
  const location = useLocation();

  if (isBottomNavHidden(location.pathname)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px]">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto border-t border-qr-hairline bg-[var(--bg-glass-elevated)] pb-[var(--safe-bottom)] shadow-qr-nav backdrop-blur-lg"
      >
        <div className="flex h-16 items-stretch justify-around px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => triggerHaptic(6)}
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                    isActive
                      ? 'font-semibold text-accent'
                      : 'text-qr-ink-muted hover:text-qr-ink-primary',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="bottom-nav-active-bar"
                        transition={SNAPPY_SPRING}
                        className="absolute top-0 h-[2px] w-7 rounded-b-full bg-qr-accent"
                      />
                    )}
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={isActive ? 2.15 : 1.75}
                    />
                    <span className="leading-none">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
