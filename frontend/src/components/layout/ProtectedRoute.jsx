import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { rolePaths } from "../../context/AuthContext.jsx";
export function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user)
    return (
      <Navigate
        to={"/auth/login?role=" + encodeURIComponent(roles?.[0] || "Pet Owner")}
        replace
        state={{ from: location.pathname }}
      />
    );
  if (roles && !roles.includes(user.role))
    return <Navigate to={rolePaths[user.role] || "/"} replace />;
  return children;
}
