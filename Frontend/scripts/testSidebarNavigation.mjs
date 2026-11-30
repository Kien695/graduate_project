import assert from "node:assert/strict";
import { getVisibleSidebarItems } from "../src/utils/sidebarNavigation.js";

const items = [
  { to: "/admin/dashboard", label: "Trang chủ", feature: "dashboard" },
  { to: "/admin/vehicles", label: "Xe", feature: "vehicles" },
  { to: "/admin/accessories", label: "Phụ kiện", feature: "accessories" },
  { to: "/admin/orders", label: "Đơn đặt hàng", feature: ["orders", "accessoryOrders"] },
  { to: "/admin/contracts", label: "Hợp đồng", feature: "contracts" },
  { to: "/admin/inspections", label: "Kiểm định xe", feature: "inspections" },
  { to: "/admin/customers", label: "Khách hàng", feature: "customers" },
  { to: "/admin/employees", label: "Quản lý nhân viên", roles: ["ADMIN"] },
  { to: "/admin/permission-groups", label: "Nhóm quyền", roles: ["ADMIN"] },
  { to: "/admin/security", label: "Bảo mật", roles: ["ADMIN"] },
  { to: "/admin/profile", label: "Thông tin cá nhân" },
  { to: "/admin/monitoring", label: "Giám sát hệ thống", roles: ["ADMIN", "MANAGER"] },
  { to: "/admin/backups", label: "Sao lưu & phục hồi", roles: ["ADMIN"] },
];

const unrestricted = { unrestricted: true };
const labels = (visibleItems) => visibleItems.map((item) => item.label);

assert.deepEqual(
  labels(getVisibleSidebarItems(items, { role: "ADMIN" }, unrestricted)),
  [
    "Khách hàng",
    "Quản lý nhân viên",
    "Nhóm quyền",
    "Bảo mật",
    "Thông tin cá nhân",
    "Giám sát hệ thống",
    "Sao lưu & phục hồi",
  ],
);

assert.deepEqual(
  labels(getVisibleSidebarItems(items, { role: "STAFF" }, unrestricted)),
  [
    "Trang chủ",
    "Xe",
    "Phụ kiện",
    "Đơn đặt hàng",
    "Hợp đồng",
    "Kiểm định xe",
    "Khách hàng",
    "Thông tin cá nhân",
  ],
);

console.log("Sidebar navigation role tests passed");
