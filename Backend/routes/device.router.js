const express = require("express");
const c = require("../controller/device.controller");
const { auth, authorize } = require("../middleware/auth.middleware");
const r = express.Router();
r.use(auth);
r.get("/", c.list);
r.delete("/:id", c.remove);
r.post("/check-login", c.check);
// Man quan tri "Bao mat he thong" - xem/dang xuat phien cua MOI nguoi dung
// (nhan vien + khach hang), chi danh cho admin.
r.get("/all", authorize("admin"), c.listAll);
r.delete("/:id/force", authorize("admin"), c.removeAny);
module.exports = r;
