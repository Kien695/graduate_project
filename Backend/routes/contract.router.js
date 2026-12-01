const express = require("express");
const c = require("../controller/contract.controller");
const { auth, authorize } = require("../middleware/auth.middleware");
const {
  enforceContractAccess,
  enforceContractCreate,
  enforceContractSecurityChange,
  loadMacSecurityAdmin,
  requireMacSecurityAdmin,
} = require("../middleware/mac.middleware");
const r = express.Router();
const { GROUPS, loadContractGroup, requireGroup, requireGroupStrict } = require("../middleware/contractWorkflow.middleware");
// Admin has full access to contract management (see requireGroup's admin
// bypass in contractWorkflow.middleware.js and the role==="admin" checks in
// contract.service.js) - no longer blanket-denied here.
r.use(auth);
r.use(loadMacSecurityAdmin);
r.use(loadContractGroup);
r.get("/capabilities", c.capabilities);
r.get("/", authorize("admin", "manager", "staff"), c.list);
r.post(
  "/",
  requireGroup(GROUPS.EMPLOYEE),
  enforceContractCreate,
  c.create,
);
r.get("/:id", enforceContractAccess, c.get);
r.delete(
  "/:id",
  requireGroup(GROUPS.EMPLOYEE),
  enforceContractAccess,
  c.remove,
);
r.put(
  "/:id",
  requireGroup(GROUPS.EMPLOYEE),
  enforceContractAccess,
  c.update,
);
r.post("/:id/submit", requireGroup(GROUPS.EMPLOYEE), enforceContractAccess, c.submit);
r.post(
  "/:id/approve",
  requireGroup(GROUPS.LEADER),
  enforceContractAccess,
  c.approve,
);
r.post("/:id/return", requireGroup(GROUPS.LEADER), enforceContractAccess, c.returnForRevision);
r.post("/:id/reject", requireGroup(GROUPS.LEADER, GROUPS.DIRECTOR), enforceContractAccess, c.reject);
r.post("/:id/sign", requireGroup(GROUPS.DIRECTOR), enforceContractAccess, c.sign);
// Thanh toan giao cho nhan vien ban hang - admin chi quan sat, KHONG duoc
// tu minh thanh toan thay (dung requireGroupStrict, khong mien tru admin).
r.post(
  "/:id/payment",
  requireGroupStrict(GROUPS.EMPLOYEE),
  enforceContractAccess,
  c.payment,
);
// Audit log chi tiet (IP, du lieu truoc/sau...) chi danh cho admin xem -
// day la cong cu giam sat, khac voi "Lich su xu ly" (contract_workflow_history,
// tra ve sẵn trong GET /:id) van hien thi cho moi actor de ho ra quyet dinh.
r.get("/:id/audit-logs", authorize("admin"), enforceContractAccess, c.logs);
r.patch(
  "/:id/security-level",
  requireMacSecurityAdmin,
  enforceContractAccess,
  enforceContractSecurityChange,
  c.security,
);
module.exports = r;
