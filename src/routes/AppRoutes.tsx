import {Navigate, Route, Routes} from 'react-router-dom';
import {AppLayout} from '../layouts/AppLayout';
import {AuthLayout} from '../layouts/AuthLayout';
import {DashboardPage} from '../pages/DashboardPage';
import {FinancePage} from '../pages/FinancePage';
import {HelpPage} from '../pages/HelpPage';
import {InventoryPage} from '../pages/InventoryPage';
import {LandingPage} from '../pages/LandingPage';
import {LoginPage} from '../pages/LoginPage';
import {NotificationsPage} from '../pages/NotificationsPage';
import {PricingPage} from '../pages/PricingPage';
import {RegisterPage} from '../pages/RegisterPage';
import {SalesPage} from '../pages/SalesPage';
import {SettingsPage} from '../pages/SettingsPage';
import {SupportPage} from '../pages/SupportPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
