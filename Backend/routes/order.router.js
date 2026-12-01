const express = require("express");
const c = require("../controller/order.controller");
const { auth, authorize } = require("../middleware/auth.middleware");
const { GROUPS, loadContractGroup, requireGroup } = require("../middleware/contractWorkflow.middleware");
const r = express.Router();
// Admin co toan quyen (xem danh sach don hang phuc vu man Hop dong, v.v.) -
// khong bi chan nhu truoc nua, xem requireGroup's admin bypass.
r.use(auth);
r.use(loadContractGroup);
r.get("/capabilities", c.capabilities);
r.get("/my-orders", c.list);
r.post("/", c.create);
r.get("/", authorize("admin", "manager", "staff"), c.list);
r.get("/:id", c.get);
r.put("/:id", authorize("admin", "manager", "staff"), c.update);
r.post("/:id/confirm", requireGroup(GROUPS.EMPLOYEE), c.confirm);
r.post("/:id/cancel", c.cancel);
r.post("/:id/complete", authorize("admin", "manager", "staff"), c.complete);
module.exports = r;
