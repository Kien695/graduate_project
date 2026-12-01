const { systemDatabase, withSystemTransaction } = require("../database/database");
const { ErrorHandler } = require("../middleware/errorMiddleware");

const PRIVILEGES = ["SELECT", "INSERT", "UPDATE", "DELETE"];
const FEATURES = Object.freeze({
  dashboard: {
    label: "Dashboard",
    tables: ["dashboard_overview"],
    operations: ["SELECT"],
  },
  vehicles: {
    label: "Xe",
    tables: ["vehicles"],
    operations: PRIVILEGES,
    // crud.controller.js luon ghi audit log ngay sau khi tao/sua/xoa, bang
    // chinh role cua nhan vien dang thao tac - thieu quyen nay thi UPDATE/
    // INSERT/DELETE vehicles van thanh cong that (da commit) nhung buoc ghi
    // audit_logs ngay sau do bi Postgres chan (42501), loi nay bi dich nham
    // thanh "khong co quyen thuc hien thao tac" du du lieu da thay doi roi.
    supportPrivileges: {
      INSERT: [{ table: "audit_logs", privilege: "INSERT" }],
      UPDATE: [{ table: "audit_logs", privilege: "INSERT" }],
      DELETE: [{ table: "audit_logs", privilege: "INSERT" }],
    },
  },
  accessories: {
    label: "Phụ kiện",
    tables: ["accessories"],
    operations: PRIVILEGES,
    supportPrivileges: {
      INSERT: [{ table: "audit_logs", privilege: "INSERT" }],
      UPDATE: [{ table: "audit_logs", privilege: "INSERT" }],
      DELETE: [{ table: "audit_logs", privilege: "INSERT" }],
    },
  },
  orders: {
    label: "Đơn đặt hàng",
    tables: ["orders"],
    // order.service.list joins vehicles/customers and reads the latest inspection.
    readTables: [
      "customers",
      "vehicles",
      "inspections",
      "contracts",
      "payments",
    ],
    // Xác nhận/Hủy/Hoàn tất đơn (transition) cùng transaction còn cập nhật
    // trạng thái xe và ghi audit log/notification — thiếu các quyền này thì
    // UPDATE orders vẫn pass nhưng UPDATE vehicles ngay sau đó bị Postgres
    // chặn (42501), toàn bộ transaction rollback.
    supportPrivileges: {
      UPDATE: [
        { table: "vehicles", privilege: "UPDATE" },
        { table: "audit_logs", privilege: "INSERT" },
        { table: "notifications", privilege: "INSERT" },
      ],
    },
    operations: PRIVILEGES,
  },
  contracts: {
    label: "Hợp đồng",
    tables: ["contracts", "payments"],
    // Contract list/detail resolves its order, customer, vehicle, MAC label and
    // payment creator. These remain read-only supporting tables.
    readTables: [
      "orders",
      "customers",
      "vehicles",
      "security_levels",
      "users",
      "audit_logs",
      "inspections",
      "contract_workflow_history",
    ],
    supportPrivileges: {
      INSERT: [{ table: "audit_logs", privilege: "INSERT" }],
      UPDATE: [
        { table: "audit_logs", privilege: "INSERT" },
        { table: "notifications", privilege: "INSERT" },
        { table: "contract_workflow_history", privilege: "INSERT" },
      ],
      DELETE: [
        { table: "audit_logs", privilege: "INSERT" },
        { table: "notifications", privilege: "INSERT" },
      ],
    },
    operations: PRIVILEGES,
  },
  inspections: { label: "Kiểm định xe", tables: ["inspections", "inspection_images"], readTables: ["vehicles", "orders", "contracts", "users", "customers"], operations: PRIVILEGES },
  customers: { label: "Khách hàng", tables: ["customers", "customer_storage"], operations: PRIVILEGES },
  accessoryOrders: {
    label: "Đơn phụ kiện",
    tables: ["accessory_orders"],
    readTables: ["customers", "accessories"],
    // Hủy đơn phụ kiện hoàn lại tồn kho (UPDATE accessories) trong cùng
    // transaction, cộng audit log/notification — cùng lý do như orders.
    supportPrivileges: {
      UPDATE: [
        { table: "accessories", privilege: "UPDATE" },
        { table: "audit_logs", privilege: "INSERT" },
        { table: "notifications", privilege: "INSERT" },
      ],
    },
    operations: PRIVILEGES,
  },
});

// Inspection operations write supporting records in the same transaction.
// Keep those database privileges coupled to the corresponding feature action.
FEATURES.inspections.supportPrivileges = {
  INSERT: [{ table: "notifications", privilege: "INSERT" }],
  UPDATE: [
    { table: "vehicles", privilege: "UPDATE" },
    { table: "audit_logs", privilege: "INSERT" },
    { table: "notifications", privilege: "INSERT" },
  ],
};

const quoteIdentifier = (value) => {
  if (!/^[a-z_][a-z0-9_]{0,62}$/.test(value))
    throw new ErrorHandler("Tên role PostgreSQL không hợp lệ", 400);
  return `"${value}"`;
};
const getEmployee = async (employeeId, client = systemDatabase) => {
  const { rows } = await client.query(
    `SELECT e.id,e.user_id,u.db_user FROM employees e JOIN users u ON u.id=e.user_id WHERE e.id=$1`,
    [employeeId],
  );
  if (!rows[0]) throw new ErrorHandler("Không tìm thấy nhân viên", 404);
  if (!rows[0].db_user)
    throw new ErrorHandler("Nhân viên chưa được liên kết role PostgreSQL; hãy đặt lại mật khẩu để tạo role", 409);
  return rows[0];
};
const existingFeatures = async (client) => {
  const names = [
    ...new Set(
      Object.values(FEATURES).flatMap((f) => [
        ...f.tables,
        ...(f.readTables || []),
        ...Object.values(f.supportPrivileges || {})
          .flat()
          .map((entry) => entry.table),
      ]),
    ),
  ];
  const { rows } = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name=ANY($1::text[])",
    [names],
  );
  const found = new Set(rows.map((r) => r.table_name));
  return Object.fromEntries(Object.entries(FEATURES).filter(([, f]) => f.tables.every((t) => found.has(t))));
};
const readWithClient = async (employeeId, client) => {
  const employee = await getEmployee(employeeId, client);
  const features = await existingFeatures(client);
  const checks = Object.entries(features).flatMap(([featureKey, feature]) =>
    feature.operations.flatMap((privilege) =>
      feature.tables.map((tableName) => ({
        feature_key: featureKey,
        table_name: tableName,
        privilege,
      })),
    ),
  );
  const { rows } = await client.query(
    `SELECT x.feature_key,x.table_name,x.privilege,
       has_table_privilege(
         $1::text,
         format('%I.%I','public'::text,x.table_name)::text,
         x.privilege
       ) AS effective,
       EXISTS (
         SELECT 1 FROM information_schema.role_table_grants g
         WHERE g.grantee=$1::text AND g.table_schema='public'
           AND g.table_name=x.table_name AND g.privilege_type=x.privilege
       ) AS direct
     FROM jsonb_to_recordset($2::jsonb)
       AS x(feature_key text,table_name text,privilege text)`,
    [employee.db_user, JSON.stringify(checks)],
  );
  // "effective" là trạng thái Postgres thật (có thể bị rò rỉ qua readTables của
  // feature khác). "permissions" (declared) chỉ phản ánh đúng những gì admin đã
  // tick cho CHÍNH feature này — dùng để hiển thị checkbox/menu, tránh hiểu nhầm
  // như case "Kiểm định xe" vô tình làm "Xe"/"Đơn đặt hàng" hiện lên.
  const { rows: declaredRows } = await client.query(
    "SELECT feature_key,privilege FROM employee_feature_permissions WHERE employee_id=$1",
    [employee.id],
  );
  const declaredSet = new Set(declaredRows.map((row) => `${row.feature_key}:${row.privilege}`));
  const result = Object.entries(features).map(([key, feature]) => {
    const permissions = {};
    const effective = {};
    const external = {};
    for (const privilege of feature.operations) {
      const matches = rows.filter(
        (row) => row.feature_key === key && row.privilege === privilege,
      );
      effective[privilege] = matches.every((row) => row.effective);
      permissions[privilege] = declaredSet.has(`${key}:${privilege}`);
      external[privilege] = matches.some(
        (row) => row.effective && !row.direct,
      );
    }
    return { key, label: feature.label, operations: feature.operations, permissions, effective, external };
  });
  return { dbUser: employee.db_user, features: result };
};
const read = (employeeId) => readWithClient(employeeId, systemDatabase);
const readForUser = async (userId) => {
  const { rows } = await systemDatabase.query(
    "SELECT id FROM employees WHERE user_id=$1",
    [userId],
  );
  if (!rows[0])
    throw new ErrorHandler("Không tìm thấy hồ sơ nhân viên của tài khoản", 404);
  return read(rows[0].id);
};
const update = async (employeeId, requested = {}) => withSystemTransaction(async (client) => {
  const employee = await getEmployee(employeeId, client);
  const features = await existingFeatures(client);
  const role = quoteIdentifier(employee.db_user);
  await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`);

  // Multiple features can share a table (Dashboard and the detail screens).
  // Build the final desired ACL first so a later feature cannot accidentally
  // revoke a privilege selected by an earlier feature.
  const managedTables = new Set();
  const insertTables = new Set();
  const desired = new Map();
  // "declared" lưu đúng những lựa chọn trực tiếp cho CHÍNH feature đó (không
  // tính phần SELECT kéo theo qua readTables của feature khác) — dùng để hiển
  // thị checkbox/menu, tách khỏi "desired" (dùng cho GRANT/REVOKE thật).
  const declared = [];
  const want = (table, privilege) => {
    managedTables.add(table);
    if (!desired.has(table)) desired.set(table, new Set());
    desired.get(table).add(privilege);
  };
  for (const [key, feature] of Object.entries(features)) {
    const selection = requested[key] || {};
    for (const table of feature.tables) {
      managedTables.add(table);
      if (feature.operations.includes("INSERT")) insertTables.add(table);
    }
    for (const table of feature.readTables || []) managedTables.add(table);
    for (const entries of Object.values(feature.supportPrivileges || {}))
      for (const entry of entries) {
        managedTables.add(entry.table);
        if (entry.privilege === "INSERT") insertTables.add(entry.table);
      }
    for (const privilege of feature.operations) {
      if (selection[privilege] === true) {
        declared.push({ feature_key: key, privilege });
        for (const table of feature.tables) want(table, privilege);
        for (const entry of feature.supportPrivileges?.[privilege] || [])
          want(entry.table, entry.privilege);
      }
    }
    if (feature.operations.some((privilege) => selection[privilege] === true))
      for (const table of feature.readTables || []) want(table, "SELECT");
  }
  const allTables = [...managedTables];
  for (const privilege of PRIVILEGES) {
    let granted = allTables.filter(
      (table) => desired.get(table)?.has(privilege) === true,
    );
    const revoked = allTables.filter(
      (table) => desired.get(table)?.has(privilege) !== true,
    );
    if (privilege === "UPDATE" && granted.includes("contracts")) {
      await client.query(`REVOKE UPDATE ON TABLE public.contracts FROM ${role}`);
      await client.query(
        `GRANT UPDATE (order_id,customer_id,contract_number,total_amount,status,terms,approved_by,approved_at,signed_at,updated_at,created_by,submitted_at,signed_by,decision_reason,decision_by,decision_at) ON TABLE public.contracts TO ${role}`,
      );
      granted = granted.filter((table) => table !== "contracts");
    }
    if (privilege === "INSERT" && granted.includes("contracts")) {
      await client.query(`REVOKE INSERT ON TABLE public.contracts FROM ${role}`);
      await client.query(
        `GRANT INSERT (order_id,customer_id,contract_number,total_amount,status,terms,created_by) ON TABLE public.contracts TO ${role}`,
      );
      granted = granted.filter((table) => table !== "contracts");
    }
    // Clearance is security-administration data, never a feature permission.
    if (privilege === "UPDATE" && granted.includes("users")) {
      await client.query(`REVOKE UPDATE ON TABLE public.users FROM ${role}`);
      granted = granted.filter((table) => table !== "users");
    }
    if (granted.length)
      await client.query(
        `GRANT ${privilege} ON TABLE ${granted.map((table) => `public.${quoteIdentifier(table)}`).join(",")} TO ${role}`,
      );
    if (revoked.length)
      await client.query(
        `REVOKE ${privilege} ON TABLE ${revoked.map((table) => `public.${quoteIdentifier(table)}`).join(",")} FROM ${role}`,
      );
  }
  const { rows: sequenceRows } = await client.query(
    `SELECT table_name,
       pg_get_serial_sequence(
         format('%I.%I','public'::text,table_name)::text,
         'id'::text
       ) sequence_name
     FROM unnest($1::text[]) AS source(table_name)`,
    [[...insertTables]],
  );
  const grantedSequences = sequenceRows.filter(
    (row) => row.sequence_name && desired.get(row.table_name)?.has("INSERT"),
  );
  const revokedSequences = sequenceRows.filter(
    (row) => row.sequence_name && !desired.get(row.table_name)?.has("INSERT"),
  );
  if (grantedSequences.length)
    await client.query(
      `GRANT USAGE,SELECT ON SEQUENCE ${grantedSequences.map((row) => row.sequence_name).join(",")} TO ${role}`,
    );
  if (revokedSequences.length)
    await client.query(
      `REVOKE USAGE,SELECT ON SEQUENCE ${revokedSequences.map((row) => row.sequence_name).join(",")} FROM ${role}`,
    );
  await client.query("DELETE FROM employee_feature_permissions WHERE employee_id=$1", [employeeId]);
  if (declared.length)
    await client.query(
      `INSERT INTO employee_feature_permissions(employee_id,feature_key,privilege)
       SELECT $1,feature_key,privilege FROM jsonb_to_recordset($2::jsonb)
         AS x(feature_key text,privilege text)`,
      [employeeId, JSON.stringify(declared)],
    );
  const current = await readWithClient(employeeId, client);
  const blocked = current.features.flatMap((f) =>
    f.operations
      .filter((p) =>
        requested[f.key]?.[p] !== true &&
        f.effective[p] &&
        f.external[p],
      )
      .map((p) => `${f.label}: ${p}`),
  );
  if (blocked.length)
    throw new ErrorHandler("Không thể thu quyền vì role vẫn nhận quyền từ PUBLIC, role kế thừa hoặc quyền sở hữu", 409, blocked.map((message) => ({ message })));
  return current;
});

module.exports = { FEATURES, PRIVILEGES, quoteIdentifier, read, readForUser, update };

