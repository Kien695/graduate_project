import { Navigate } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  loadCurrentUser,
  loadNavigationPermissions,
} from "../../redux/slices/authSlice";
import { hasAdminAccess, hasRole } from "../../utils/adminAccess";

export default function ProtectedRouter({
  children,
  allowedRoles,
  deniedRoles,
  requiredFeature,
}) {
  const dispatch = useDispatch();
  const {
    isAuthenticated,
    user,
    validated,
    navigationPermissions,
    permissionsLoading,
  } = useSelector(
    (state) => state.auth,
  );
  useEffect(() => {
    if (isAuthenticated && !validated) dispatch(loadCurrentUser());
  }, [dispatch, isAuthenticated, validated]);
  useEffect(() => {
    if (
      isAuthenticated &&
      validated &&
      user &&
      !navigationPermissions &&
      !permissionsLoading
    )
      dispatch(loadNavigationPermissions());
  }, [
    dispatch,
    isAuthenticated,
    validated,
    user,
    navigationPermissions,
    permissionsLoading,
  ]);
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!validated)
    return (
      <div className="grid min-h-screen place-items-center">
        Đang xác thực quyền truy cập...
      </div>
    );
  if (!navigationPermissions || permissionsLoading)
    return (
      <div className="grid min-h-screen place-items-center">
        Đang tải quyền truy cập...
      </div>
    );
  if (!hasAdminAccess(user))
    return (
      <Navigate to="/admin/login" replace state={{ unauthorized: true }} />
    );
  if (deniedRoles?.length && hasRole(user, deniedRoles))
    return <Navigate to="/admin/forbidden" replace />;
  if (allowedRoles?.length && !hasRole(user, allowedRoles))
    return <Navigate to="/admin/forbidden" replace />;
  if (
    requiredFeature &&
    !navigationPermissions.unrestricted &&
    !(Array.isArray(requiredFeature) ? requiredFeature : [requiredFeature]).some(
      (feature) => navigationPermissions[feature] === true,
    )
  )
    return <Navigate to="/admin/profile" replace state={{ forbidden: true }} />;
  return children;
}
