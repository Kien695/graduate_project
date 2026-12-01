const { database, systemDatabase } = require("../database/database");
const { ErrorHandler } = require("../middleware/errorMiddleware");
const list = async (userId) => {
  const { rows } = await database.query(
    "SELECT id,device_id,device_type,user_agent,ip_address,expires_at,revoked_at,created_at FROM user_sessions WHERE user_id=$1 ORDER BY created_at DESC",
    [userId],
  );
  return rows;
};
const remove = async (id, userId) => {
  const { rows } = await database.query(
    "UPDATE user_sessions SET revoked_at=NOW() WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL RETURNING id",
    [id, userId],
  );
  if (!rows[0])
    throw new ErrorHandler("Không tìm thấy thiết bị đang đăng nhập", 404);
  return rows[0];
};
// Danh sach phien dang nhap cua TAT CA nguoi dung (nhan vien + khach hang) -
// chi danh cho man quan tri (route gan authorize("admin")), dung thang
// systemDatabase vi day la thao tac quan tri xuyen user, khong phai du lieu
// nghiep vu cua rieng nguoi dang goi.
const listAll = async ({ page = 1, limit = 50, search = "" } = {}) => {
  page = Math.max(Number(page) || 1, 1);
  limit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const values = [];
  let where = "";
  if (String(search || "").trim()) {
    values.push(`%${String(search).trim()}%`);
    where = `WHERE u.email ILIKE $${values.length} OR u.full_name ILIKE $${values.length} OR u.username ILIKE $${values.length}`;
  }
  const countValues = [...values];
  values.push(limit, (page - 1) * limit);
  const [{ rows }, { rows: countRows }] = await Promise.all([
    systemDatabase.query(
      `SELECT s.id,s.device_id,s.device_type,s.user_agent,s.ip_address,
         s.expires_at,s.revoked_at,s.created_at,
         u.id user_id,u.email,u.full_name,u.username,LOWER(u.role) role
       FROM user_sessions s JOIN users u ON u.id=s.user_id
       ${where}
       ORDER BY s.created_at DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    ),
    systemDatabase.query(
      `SELECT COUNT(*)::int total FROM user_sessions s JOIN users u ON u.id=s.user_id ${where}`,
      countValues,
    ),
  ]);
  return { items: rows, page, limit, total: countRows[0]?.total || 0 };
};
const removeAny = async (id) => {
  const { rows } = await systemDatabase.query(
    "UPDATE user_sessions SET revoked_at=NOW() WHERE id=$1 AND revoked_at IS NULL RETURNING id",
    [id],
  );
  if (!rows[0])
    throw new ErrorHandler("Không tìm thấy thiết bị đang đăng nhập", 404);
  return rows[0];
};
const check = async (user) => {
  const { rows } = await database.query(
    `SELECT device_type,COUNT(*)::int active_devices
     FROM user_sessions
     WHERE user_id=$1 AND revoked_at IS NULL AND expires_at>NOW()
     GROUP BY device_type`,
    [user.id],
  );
  const byType = Object.fromEntries(
    rows.map((row) => [
      String(row.device_type).toUpperCase(),
      row.active_devices,
    ]),
  );
  const activeDevices = rows.reduce(
    (total, row) => total + row.active_devices,
    0,
  );
  return {
    activeDevices,
    activeByType: byType,
    policy: user.role === "customer" ? { PC: 1, MOBILE: 1 } : { TOTAL: 1 },
  };
};
module.exports = { list, remove, listAll, removeAny, check };
