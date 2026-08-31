import { Navigate, Outlet, useLocation } from "react-router";

import { useAuth } from "../context/AuthContext";

export default function AdminRoute() {
  const { user } = useAuth();
  const location = useLocation();

  if (user.role !== "ADMIN") {
    return (
      <Navigate
        to="/dashboard"
        replace
        state={{ accessDenied: true, attemptedPath: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
