// Xac minh tinh nguyen ven cua bang audit_logs (append-only, xem migration
// 20261201_audit_logs_worm.sql). Doc toan bo bang theo id tang dan, tu tinh
// lai row_hash cua tung dong tu prev_hash + noi dung dong do, so voi row_hash
// da luu san - neu co ai do tat trigger chan UPDATE/DELETE roi sua/xoa/chen
// giua 1 dong bat ky, chuoi hash tu dong do ve sau se khong con khop.
// Chay: node scripts/verifyAuditChain.js
require("dotenv").config({ quiet: true });
const { systemDatabase: db } = require("../database/database");
const crypto = require("node:crypto");

const computeHash = (prevHash, row) =>
  crypto
    .createHash("sha256")
    .update(
      [prevHash || "", row.action || "", row.entity_type || "", row.entity_id || "", row.created_at].join("|"),
    )
    .digest("hex");

const main = async () => {
  // Lay created_at duoi dang text ngay trong SQL (::text) de co dung chuoi
  // ky tu ma trigger audit_logs_compute_hash() da dung khi tinh hash - neu
  // doc ra Date roi tu format lai o Node se lech chuoi va sai hash oan.
  const { rows } = await db.query(
    `SELECT id, action, entity_type, entity_id, created_at::text AS created_at, row_hash, prev_hash
     FROM audit_logs ORDER BY id ASC`,
  );
  let prevHash = "";
  let brokenAt = null;
  for (const row of rows) {
    if (row.row_hash === null) {
      // Dong duoc tao truoc khi migration nay chay, chua co hash - bo qua,
      // chi xac minh chuoi bat dau tu dong dau tien co hash.
      continue;
    }
    if (row.prev_hash !== prevHash || row.row_hash !== computeHash(prevHash, row)) {
      brokenAt = row.id;
      break;
    }
    prevHash = row.row_hash;
  }

  if (brokenAt) {
    console.error(`FAIL: chuoi hash audit_logs bi dut tai id=${brokenAt} - co the da bi sua/xoa/chen trai phep.`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: chuoi hash audit_logs nguyen ven (${rows.length} dong da kiem tra).`);
  }
};

main()
  .catch((error) => {
    console.error("Khong the xac minh:", error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
