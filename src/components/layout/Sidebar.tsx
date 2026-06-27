import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Stethoscope, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/app/hooks';
import { PLAN_FEATURES } from '@/features/auth/planFeatures';
import { navSections, type NavItem } from './navConfig';

function isVisible(item: NavItem, role: string | undefined, plan: string | undefined): boolean {
  if (item.roles && (!role || !item.roles.includes(role as never))) return false;
  if (item.feature) {
    // Unknown plan -> show (server still enforces); known plan -> respect map.
    if (plan && !PLAN_FEATURES[plan as keyof typeof PLAN_FEATURES]?.[item.feature]) return false;
  }
  return true;
}

/** The brand/header row shared by the desktop rail and the mobile drawer. */
function Brand({ collapsed, onClose }: { collapsed: boolean; onClose?: () => void }) {
  return (
    <div className="flex h-16 items-center gap-2 border-b px-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Stethoscope className="h-5 w-5" />
      </span>
      {!collapsed && <span className="text-lg font-bold tracking-tight">MediPOS</span>}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="ml-auto rounded-md p-1 text-muted-foreground hover:bg-accent"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

/** Role/plan-filtered nav links, shared by both the desktop rail and mobile drawer. */
function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const role = useAppSelector((s) => s.auth.user?.role);
  const plan = useAppSelector((s) => s.auth.tenant?.plan);

  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4  [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {navSections.map((section) => {
        const items = section.items.filter((i) => isVisible(i, role, plan));
        if (items.length === 0) return null;
        return (
          <div key={section.heading}>
            {!collapsed && (
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {section.heading}
              </p>
            )}
            <div className="space-y-1">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      collapsed && 'justify-center px-0',
                    )
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

/** Desktop rail: persistent, collapsible, hidden below `md`. */
export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-card md:flex"
    >
      <Brand collapsed={collapsed} />
      <NavList collapsed={collapsed} />
    </motion.aside>
  );
}

/** Mobile drawer: off-canvas, slides in over a backdrop. Only rendered below `md`. */
export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            aria-hidden
          />
          <motion.aside
            initial={{ x: -288 }}
            animate={{ x: 0 }}
            exit={{ x: -288 }}
            transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
            className="absolute left-0 top-0 flex h-full w-72 flex-col border-r bg-card shadow-xl"
            role="dialog"
            aria-modal="true"
          >
            <Brand collapsed={false} onClose={onClose} />
            <NavList collapsed={false} onNavigate={onClose} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
