import { hasRole } from "./adminAccess.js";

export const ADMIN_SIDEBAR_ROUTES = new Set([
  "/admin/customers",
  "/admin/employees",
  "/admin/permission-groups",
  "/admin/security",
  "/admin/contracts",
  "/admin/profile",
  "/admin/monitoring",
  "/admin/backups",
]);

export const getVisibleSidebarItems = (items, user, permissions) => {
  const roleVisibleItems = hasRole(user, ["ADMIN"])
    ? items.filter((item) => ADMIN_SIDEBAR_ROUTES.has(item.to))
    : items;

  return roleVisibleItems.filter(
    (item) =>
      (!item.roles || hasRole(user, item.roles)) &&
      (!item.feature ||
        permissions?.unrestricted ||
        (Array.isArray(item.feature) ? item.feature : [item.feature]).some(
          (feature) => permissions?.[feature] === true,
        )),
  );
};
