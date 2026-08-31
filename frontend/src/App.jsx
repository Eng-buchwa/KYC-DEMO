import { Navigate, Outlet, Route, Routes } from "react-router";

import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import Loader from "./components/ui/Loader";
import { useAuth } from "./context/AuthContext";
import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import AdminKYCDetailPage from "./pages/AdminKYCDetailPage";
import AdminKYCPage from "./pages/AdminKYCPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import OrganizationPage from "./pages/OrganizationPage";
import RegisterPage from "./pages/RegisterPage";
import KYCPage from "./pages/KYCPage";
import VerificationPage from "./pages/VerificationPage";

function PublicRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

function RootRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
}

function AppLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <Loader size="lg" label="Restoring your TRADA session" />
      <div className="text-center">
        <p className="text-sm font-semibold text-ink-900">Restoring secure session</p>
        <p className="mt-1 text-xs text-slate-500">Connecting to TRADA</p>
      </div>
    </div>
  );
}

export default function App() {
  const { loading } = useAuth();

  if (loading) return <AppLoadingScreen />;

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/organization" element={<OrganizationPage />} />
          <Route path="/kyc" element={<KYCPage />} />
          <Route path="/verification" element={<VerificationPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/kyc" element={<AdminKYCPage />} />
            <Route path="/admin/kyc/:kycId" element={<AdminKYCDetailPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
