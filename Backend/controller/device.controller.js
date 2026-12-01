const s = require("../service/device.service");
const { catchAsyncError } = require("../middleware/catchAsyncError");
const { successResponse } = require("../utils/response");
const list = catchAsyncError(async (req, res) =>
  successResponse(
    res,
    200,
    "Lấy thiết bị thành công",
    await s.list(req.user.id),
  ),
);
const remove = catchAsyncError(async (req, res) =>
  successResponse(
    res,
    200,
    "Đăng xuất thiết bị thành công",
    await s.remove(req.params.id, req.user.id),
  ),
);
const check = catchAsyncError(async (req, res) =>
  successResponse(
    res,
    200,
    "Kiểm tra thiết bị thành công",
    await s.check(req.user),
  ),
);
const listAll = catchAsyncError(async (req, res) =>
  successResponse(
    res,
    200,
    "Lấy danh sách phiên đăng nhập thành công",
    await s.listAll(req.query),
  ),
);
const removeAny = catchAsyncError(async (req, res) =>
  successResponse(
    res,
    200,
    "Đã đăng xuất phiên của người dùng",
    await s.removeAny(req.params.id),
  ),
);
module.exports = { list, remove, check, listAll, removeAny };
