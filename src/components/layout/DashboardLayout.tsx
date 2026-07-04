import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar, MobileSidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Breadcrumbs } from './Breadcrumbs';
import { SubscriptionBanner } from '@/components/subscription/SubscriptionBanner';
import { useAppSelector } from '@/app/hooks';

/** Authenticated shell: desktop rail + mobile drawer + topbar, animated pages. */
export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const subscriptionExpired = useAppSelector((s) => s.auth.subscriptionExpired);

  // Close the mobile drawer whenever the route changes (e.g. after tapping a link).
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Lapsed tenant: the API 402s everything except subscription/auth/tenant
  // routes, so park the user on the renewal page (pathname guard avoids loops).
  useEffect(() => {
    if (subscriptionExpired && location.pathname !== '/subscription') {
      navigate('/subscription', { replace: true });
    }
  }, [subscriptionExpired, location.pathname, navigate]);

  return (
    <div className="flex min-h-screen bg-muted/30">
      <Sidebar collapsed={collapsed} />
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onToggleSidebar={() => setCollapsed((c) => !c)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6">
          <SubscriptionBanner />
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="mx-auto max-w-7xl"
            >
              <Breadcrumbs />
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
