const jwt = require("jsonwebtoken");
const { ErrorHandler } = require("./errorMiddleware");
const { catchAsyncError } = require("./catchAsyncError");
const sessionActivity = require("../service/sessionActivity.service");
const databaseSessions = require("../service/databaseSession.service");
const { runWithDatabase } = require("../database/database");

const customerDatabaseRoutes = new Set([
  "/api/vehicles",
  "/api/accessories",
  "/api/customers",
  "/api/customer/orders",
  "/api/customer/accessory-orders",
  "/api/customer/contracts",
]);

const auth = catchAsyncError(async (req, res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : req.cookies?.accessToken;
  if (!token) return next(new ErrorHandler("Thiếu access token", 401));
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.SECRET_KEY_ACCESS_TOKEN);
  } catch (error) {
    return next(
      new ErrorHandler(
        error.name === "TokenExpiredError"
          ? "Access token đã hết hạn"
          : "Access token không hợp lệ",
        401,
      ),
    );
  }
  if (!decoded.userId || !decoded.sessionId)
    return next(new ErrorHandler("Access token khong gan voi phien dang nhap", 401));
  const user = await sessionActivity.touch({
    sessionId: decoded.sessionId,
    userId: decoded.userId,
  });
  if (!user) {
    await databaseSessions.close(decoded.sessionId);
    return next(new ErrorHandler("Phien dang nhap khong con hieu luc", 401));
  }
  if (!user.is_active || user.is_locked)
    return next(new ErrorHandler("Tai khoan khong kha dung", 401));
  req.user = user;
  req.user.role = req.user.role?.toLowerCase();
  const useCustomerDatabase =
    req.user.role === "customer" && customerDatabaseRoutes.has(req.baseUrl);
  // Every business query made for an account with a PostgreSQL login must run
  // as that login. Falling back to the owner pool would bypass RLS.
  const useSubjectDatabase = Boolean(req.user.db_user) &&
    (req.user.role !== "customer" || useCustomerDatabase);
  if (useSubjectDatabase) {
    const pool = databaseSessions.get(decoded.sessionId);
    if (!pool)
      return next(new ErrorHandler("Phiên cơ sở dữ liệu đã mất, vui lòng đăng nhập lại", 401));
    databaseSessions.touch(decoded.sessionId);
    return runWithDatabase(pool, next);
  }
  next();
});
const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role))
      return next(
        new ErrorHandler("Bạn không có quyền thực hiện thao tác này", 403),
      );
    next();
  };
const denyRoles =
  (...roles) =>
  (req, res, next) => {
    if (req.user && roles.includes(req.user.role))
      return next(
        new ErrorHandler("Vai trò của bạn không được truy cập chức năng này", 403),
      );
    next();
  };
module.exports = { auth, authorize, denyRoles };
