const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { denyRoles } = require("../middleware/auth.middleware");

const run = (role) => {
  let forwardedError;
  let allowed = false;
  denyRoles("admin")({ user: { role } }, {}, (error) => {
    forwardedError = error;
    allowed = !error;
  });
  return { forwardedError, allowed };
};

const admin = run("admin");
assert.equal(admin.allowed, false);
assert.equal(admin.forwardedError?.statusCode, 403);

for (const role of ["manager", "staff", "customer"]) {
  const result = run(role);
  assert.equal(result.allowed, true, `${role} must retain its existing access flow`);
  assert.equal(result.forwardedError, undefined);
}

for (const routerFile of [
  "dashboard.router.js",
  "vehicle.router.js",
  "accessory.router.js",
  "order.router.js",
  "accessoryOrder.router.js",
  "contract.router.js",
  "inspection.router.js",
]) {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "routes", routerFile),
    "utf8",
  );
  assert.match(
    source,
    /denyRoles\(["']admin["']\)/,
    `${routerFile} must deny Admin before handling business APIs`,
  );
}

console.log("Admin business API access policy test passed");
