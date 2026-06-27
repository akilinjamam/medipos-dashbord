import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthBootstrap } from '@/features/auth/useAuthBootstrap';
import { BootSplash } from '@/components/layout/BootSplash';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireRole } from '@/components/auth/RequireRole';
import { FeatureGate } from '@/components/auth/FeatureGate';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardHomePage } from '@/pages/DashboardHomePage';
import { ProductsPage } from '@/pages/products/ProductsPage';
import { BatchesPage } from '@/pages/batches/BatchesPage';
import { SalesPage } from '@/pages/sales/SalesPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';
import { SubscriptionPage } from '@/pages/subscription/SubscriptionPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { UpgradePage } from '@/pages/UpgradePage';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';

export default function App() {
  const { isBootstrapping } = useAuthBootstrap();

  // Wait for the silent-refresh probe to settle so we don't flash /login.
  if (isBootstrapping) return <BootSplash />;

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardHomePage />} />

          {/* Inventory */}
          <Route path="products" element={<ProductsPage />} />
          <Route path="batches" element={<BatchesPage />} />

          {/* Sales */}
          <Route path="sales" element={<SalesPage />} />
          <Route element={<RequireRole roles={['owner', 'manager']} />}>
            <Route path="reports" element={<ReportsPage />} />
            <Route path="suppliers" element={<PlaceholderPage title="Suppliers" phase="Phase 2" />} />
            <Route path="purchases" element={<PlaceholderPage title="Purchase Orders" phase="Phase 2" />} />
            <Route path="transfers" element={<PlaceholderPage title="Stock Transfers" phase="Phase 3" />} />
          </Route>

          {/* People */}
          <Route path="customers" element={<PlaceholderPage title="Customers" phase="Phase 2" />} />
          <Route element={<RequireRole roles={['owner', 'manager']} />}>
            <Route path="users" element={<PlaceholderPage title="Staff" phase="Phase 2" />} />
            <Route path="subscription" element={<SubscriptionPage />} />
          </Route>
          <Route element={<RequireRole roles={['owner']} />}>
            <Route path="branches" element={<PlaceholderPage title="Branches" phase="Phase 2" />} />
            <Route element={<FeatureGate feature="apiAccess" />}>
              <Route path="api-tokens" element={<PlaceholderPage title="API Tokens" phase="Phase 3" />} />
            </Route>
          </Route>

          {/* Notifications (Gold+) */}
          <Route element={<FeatureGate feature="smsAlerts" />}>
            <Route path="notifications" element={<PlaceholderPage title="Notifications" phase="Phase 2" />} />
          </Route>

          {/* In-app status pages */}
          <Route path="403" element={<ForbiddenPage />} />
          <Route path="upgrade" element={<UpgradePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
