import { Navigate, useRoutes } from "react-router-dom";
import { useSelector } from "react-redux";
import ProtectedRouter from "../components/ProtectRouter";
import AdminLayout from "../Layout";
import LoginPage from "../page/auth/LoginPage";
import DashboardPage from "../page/admin/DashboardPage";
import VehiclePage from "../page/admin/VehiclePage";
import AccessoryPage from "../page/admin/AccessoryPage";
import OrderPage from "../page/admin/OrderPage";
import ContractPage from "../page/admin/ContractPage";
import InspectionPage from "../page/admin/InspectionPage";
import CustomerPage from "../page/admin/CustomerPage";
import SecurityPage from "../page/admin/SecurityPage";
import EmployeePage from "../page/admin/EmployeePage";
import EmployeeDetailPage from "../page/admin/EmployeeDetailPage";
import PermissionGroupPage from "../page/admin/PermissionGroupPage";
import ProfilePage from "../page/admin/ProfilePage";
import BackupPage from "../page/admin/BackupPage";
import MonitoringPage from "../page/admin/MonitoringPage";
import ForbiddenPage from "../page/error/ForbiddenPage";
import { getAdminLandingPath } from "../utils/adminAccess";
const AdminOnly = ({ children }) => (
  <ProtectedRouter allowedRoles={["ADMIN"]}>{children}</ProtectedRouter>
);
const FeatureOnly = ({ feature, children }) => (
  <ProtectedRouter requiredFeature={feature}>{children}</ProtectedRouter>
);
const BusinessFeatureOnly = ({ feature, children }) => (
  <ProtectedRouter deniedRoles={["ADMIN"]} requiredFeature={feature}>
    {children}
  </ProtectedRouter>
);
const AdminIndexRedirect = () => {
  const user = useSelector((state) => state.auth.user);
  return <Navigate to={getAdminLandingPath(user)} replace />;
};
export default function AppRouter() {
  return useRoutes([
    { path: "/", element: <Navigate to="/admin" replace /> },
    {
      path: "/employees",
      element: (
        <AdminOnly>
          <Navigate to="/admin/employees" replace />
        </AdminOnly>
      ),
    },
    {
      path: "/employee-management",
      element: (
        <AdminOnly>
          <Navigate to="/admin/employees" replace />
        </AdminOnly>
      ),
    },
    {
      path: "/security",
      element: (
        <AdminOnly>
          <Navigate to="/admin/security" replace />
        </AdminOnly>
      ),
    },
    {
      path: "/system-security",
      element: (
        <AdminOnly>
          <Navigate to="/admin/security" replace />
        </AdminOnly>
      ),
    },
    { path: "/admin/login", element: <LoginPage /> },
    {
      path: "/admin",
      element: (
        <ProtectedRouter>
          <AdminLayout />
        </ProtectedRouter>
      ),
      children: [
        { index: true, element: <AdminIndexRedirect /> },
        { path: "forbidden", element: <ForbiddenPage /> },
        { path: "dashboard/*", element: <BusinessFeatureOnly feature="dashboard"><DashboardPage /></BusinessFeatureOnly> },
        { path: "backups", element: <AdminOnly><BackupPage /></AdminOnly> },
        { path: "monitoring", element: <ProtectedRouter allowedRoles={["ADMIN", "MANAGER"]}><MonitoringPage /></ProtectedRouter> },
        { path: "vehicles/*", element: <BusinessFeatureOnly feature="vehicles"><VehiclePage /></BusinessFeatureOnly> },
        { path: "accessories/*", element: <BusinessFeatureOnly feature="accessories"><AccessoryPage /></BusinessFeatureOnly> },
        { path: "orders/*", element: <BusinessFeatureOnly feature={["orders", "accessoryOrders"]}><OrderPage /></BusinessFeatureOnly> },
        { path: "contracts/*", element: <BusinessFeatureOnly feature="contracts"><ContractPage /></BusinessFeatureOnly> },
        { path: "inspections/*", element: <BusinessFeatureOnly feature="inspections"><InspectionPage /></BusinessFeatureOnly> },
        { path: "customers", element: <FeatureOnly feature="customers"><CustomerPage /></FeatureOnly> },
        {
          path: "employees",
          element: (
            <AdminOnly>
              <EmployeePage />
            </AdminOnly>
          ),
        },
        {
          path: "employee-management",
          element: (
            <AdminOnly>
              <EmployeePage />
            </AdminOnly>
          ),
        },
        {
          path: "employees/:id",
          element: (
            <AdminOnly>
              <EmployeeDetailPage />
            </AdminOnly>
          ),
        },
        {
          path: "permission-groups",
          element: (
            <AdminOnly>
              <PermissionGroupPage />
            </AdminOnly>
          ),
        },
        {
          path: "security",
          element: (
            <AdminOnly>
              <SecurityPage />
            </AdminOnly>
          ),
        },
        {
          path: "system-security",
          element: (
            <AdminOnly>
              <SecurityPage />
            </AdminOnly>
          ),
        },
        { path: "profile", element: <ProfilePage /> },
      ],
    },
    { path: "*", element: <Navigate to="/admin" replace /> },
  ]);
}
