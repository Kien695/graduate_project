// Chay MOT LAN sau khi sua FEATURES trong databasePermission.service.js (vi
// du them supportPrivileges cho vehicles/accessories) de cap lai GRANT that
// cho cac nhan vien DA duoc cau hinh quyen tu truoc - sua code khong tu dong
// cap lai quyen cho nhung role Postgres da ton tai, chi ap dung cho lan
// update() ke tiep. Script nay goi lai dung engine GRANT/REVOKE voi FEATURES
// moi nhat, giu nguyen lua chon quyen da khai bao cua tung nhan vien.
// Chay: node database/reapplyEmployeePermissions.js
require("dotenv").config({ quiet: true });
const { systemDatabase: database } = require("./database");
const databasePermission = require("../service/databasePermission.service");
const permissionGroup = require("../service/permissionGroup.service");

const main = async () => {
  const { rows: groups } = await database.query("SELECT id, name FROM permission_groups");
  for (const group of groups) {
    try {
      await permissionGroup.updateGroup(group.id, {});
      console.log(`OK nhom "${group.name}" (id=${group.id})`);
    } catch (error) {
      console.error(`LOI nhom "${group.name}" (id=${group.id}): ${error.message}`);
    }
  }

  const { rows: soloEmployees } = await database.query(
    `SELECT e.id, e.full_name FROM employees e
     JOIN users u ON u.id = e.user_id
     WHERE u.db_user IS NOT NULL AND e.permission_group_id IS NULL`,
  );
  for (const employee of soloEmployees) {
    try {
      const { rows: declaredRows } = await database.query(
        "SELECT feature_key, privilege FROM employee_feature_permissions WHERE employee_id=$1",
        [employee.id],
      );
      const requested = {};
      for (const row of declaredRows) {
        requested[row.feature_key] ||= {};
        requested[row.feature_key][row.privilege] = true;
      }
      await databasePermission.update(employee.id, requested);
      console.log(`OK nhan vien "${employee.full_name}" (id=${employee.id})`);
    } catch (error) {
      console.error(`LOI nhan vien "${employee.full_name}" (id=${employee.id}): ${error.message}`);
    }
  }

  console.log(`Da cap lai quyen cho ${groups.length} nhom va ${soloEmployees.length} nhan vien doc lap.`);
};

main()
  .catch((error) => {
    console.error("That bai:", error.message);
    process.exitCode = 1;
  })
  .finally(() => database.end());
