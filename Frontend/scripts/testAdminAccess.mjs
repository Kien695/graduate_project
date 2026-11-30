import assert from "node:assert/strict";
import { getAdminLandingPath, hasAdminAccess, hasRole } from "../src/utils/adminAccess.js";

assert.equal(hasAdminAccess({ role: "ADMIN" }), true);
assert.equal(hasAdminAccess({ role: "manager" }), true);
assert.equal(hasAdminAccess({ role: "STAFF" }), true);
assert.equal(hasAdminAccess({ role: "CUSTOMER" }), false);
assert.equal(hasAdminAccess(null), false);
assert.equal(hasRole({ role: "admin" }, ["ADMIN"]), true);
assert.equal(hasRole({ role: "manager" }, ["ADMIN"]), false);
assert.equal(hasRole({ role: "staff" }, ["ADMIN"]), false);
assert.equal(hasRole({ role: "customer" }, ["ADMIN"]), false);
assert.equal(getAdminLandingPath({ role: "ADMIN" }), "/admin/customers");
assert.equal(getAdminLandingPath({ role: "STAFF" }), "/admin/dashboard");
assert.equal(getAdminLandingPath({ role: "MANAGER" }), "/admin/dashboard");
console.log("Admin role access test passed");
