// import { Navigate, Outlet } from "react-router-dom";
// import { useSelector } from "react-redux";
// import type { RootState } from "../app/store";

// export default function ProtectedRoute() {
//   const token = useSelector((s: RootState) => s.auth.accessToken);
//   return token ? <Outlet /> : <Navigate to="/login" replace />;
// }

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../app/store";

export default function ProtectedRoute() {
  const location = useLocation();
  const token = useSelector((s: RootState) => s.auth.accessToken);

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}