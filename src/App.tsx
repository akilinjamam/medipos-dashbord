import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { useAuthBootstrap } from '@/features/auth/useAuthBootstrap';
import { BootSplash } from '@/components/layout/BootSplash';
import { MaintenancePage } from '@/pages/MaintenancePage';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireRole } from '@/components/auth/RequireRole';
import { FeatureGate } from '@/components/auth/FeatureGate';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { DashboardHomePage } from '@/pages/DashboardHomePage';
import { ProductsPage } from '@/pages/products/ProductsPage';
import { BatchesPage } from '@/pages/batches/BatchesPage';
import { SalesPage } from '@/pages/sales/SalesPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';
import { SubscriptionPage } from '@/pages/subscription/SubscriptionPage';
import { ManualUpgradePage } from '@/pages/subscription/ManualUpgradePage';
import { BranchesPage } from '@/pages/branches/BranchesPage';
import { UsersPage } from '@/pages/users/UsersPage';
import { SuppliersPage } from '@/pages/suppliers/SuppliersPage';
import { PurchasesPage } from '@/pages/purchases/PurchasesPage';
import { PurchaseHistoryPage } from '@/pages/purchases/PurchaseHistoryPage';
import { CustomersPage } from '@/pages/customers/CustomersPage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { TransfersPage } from '@/pages/transfers/TransfersPage';
import { ApiTokensPage } from '@/pages/apiTokens/ApiTokensPage';
import { BrandingPage } from '@/pages/branding/BrandingPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { UpgradePage } from '@/pages/UpgradePage';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';

export default function App() {
  const { isBootstrapping } = useAuthBootstrap();
  const maintenanceActive = useAppSelector((s) => s.ui.maintenanceActive);
  const maintenanceMessage = useAppSelector((s) => s.ui.maintenanceMessage);

  // Platform maintenance takes over everything — even the boot splash (the
  // bootstrap's refresh call is what usually detects it).
  if (maintenanceActive) return <MaintenancePage message={maintenanceMessage} />;

  // Wait for the silent-refresh probe to settle so we don't flash /login.
  if (isBootstrapping) return <BootSplash />;

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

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
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="purchases" element={<PurchasesPage />} />
            <Route path="purchases/history" element={<PurchaseHistoryPage />} />
            <Route path="transfers" element={<TransfersPage />} />
          </Route>

          {/* Account — available to every authenticated user. */}
          <Route path="profile" element={<ProfilePage />} />

          {/* People */}
          <Route path="customers" element={<CustomersPage />} />
          <Route element={<RequireRole roles={['owner', 'manager']} />}>
            <Route path="users" element={<UsersPage />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="subscription/upgrade" element={<ManualUpgradePage />} />
          </Route>
          <Route element={<RequireRole roles={['owner']} />}>
            <Route path="branches" element={<BranchesPage />} />
            <Route element={<FeatureGate feature="apiAccess" />}>
              <Route path="api-tokens" element={<ApiTokensPage />} />
            </Route>
            <Route element={<FeatureGate feature="whiteLabeling" />}>
              <Route path="branding" element={<BrandingPage />} />
            </Route>
          </Route>

          {/* Notifications (Gold+) */}
          <Route element={<FeatureGate feature="smsAlerts" />}>
            <Route path="notifications" element={<NotificationsPage />} />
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
