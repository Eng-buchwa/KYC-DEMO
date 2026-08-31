import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import { useAuth } from "../context/AuthContext";

const pageTitles = {
  "/dashboard": "Overview",
  "/organization": "Organization",
  "/kyc": "KYC",
  "/admin/kyc": "Admin KYC",
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = location.pathname.startsWith("/admin/kyc/")
    ? "KYC Application"
    : pageTitles[location.pathname] ?? "TRADA";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        role={user.role}
      />
      <div className="lg:pl-72">
        <Topbar
          title={pageTitle}
          user={user}
          onMenuClick={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />
        <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
