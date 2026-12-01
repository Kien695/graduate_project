require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { database } = require("./database");

const migrate = async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await database.query(sql);
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261010_staff_database_roles.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261011_dashboard_overview.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20260909_mac_four_levels.sql"), "utf8",
    ));
    console.log("Database schema migrated successfully");
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20260910_backup_settings.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20260911_remove_legacy_mac_categories.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261005_accessory_orders.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261024_customer_database_roles.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261106_permission_groups.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261106_employee_feature_permissions.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261106_contract_mac_rls.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261108_contract_workflow.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261108_order_confirmation.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261109_contract_mac_assignment.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261109_contract_mac_admin_permission.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261110_inspection_support_privileges.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261110_repair_contract_insert_privileges.sql"), "utf8",
    ));
    await database.query(fs.readFileSync(
      path.join(__dirname, "migrations", "20261201_audit_logs_worm.sql"), "utf8",
    ));
  } finally {
    await database.end();
  }
};
migrate().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
});
