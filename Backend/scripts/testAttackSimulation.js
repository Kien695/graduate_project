// Script mo phong 3 tinh huong tan cong don gian nham vao chinh he thong nay,
// dung de kiem chung cac co che bao mat da trien khai thuc su chan duoc tan
// cong (dung lai ket qua test nay khi thuyet trinh/demo truoc hoi dong).
//
// Khac voi cac script test*.js khac trong thu muc nay (goi thang service hoac
// mo transaction roi rollback de khong de lai du lieu), script nay BAT BUOC
// phai di qua that cac API HTTP (app.listen) vi muc dich la kiem tra dung
// "con duong" ma mot ke tan cong that se di qua (route -> middleware -> DB),
// khong phai kiem tra logic noi bo. Vi login() tu mo/commit transaction rieng
// cho tung lan goi (khong the gop nhieu lan goi vao 1 transaction roi rollback
// tu ben ngoai), tinh huong 3 (do mat khau) duoc don dep thu cong trong khoi
// finally thay vi dua vao rollback.
//
// 3 tinh huong:
//   1) Truy cap trai quyen   - tai khoan bi ha nhan bao mat xuong muc thap
//      nhat, co goi lay 1 hop dong co nhan cao hon -> ky vong bi chan 403.
//   2) Dung lai phien da bi thu hoi - dang nhap 2 lan lien tiep cung 1 tai
//      khoan nhan vien/quan tri (chi duoc 1 thiet bi), roi dung refresh token
//      cua lan dang nhap dau (da bi thu hoi) -> ky vong bi tu choi 401.
//   3) Do mat khau (brute-force) - gui sai mat khau lien tuc cho toi khi vuot
//      nguong quy dinh -> ky vong tai khoan bi khoa 423, va van bi khoa ke ca
//      khi sau do gui dung mat khau.
//
// Dung toi da bien ADMIN_EMAIL/ADMIN_PASSWORD san co (giong cac script khac),
// khong dong gia bat ky tai khoan that nao cua nguoi dung khac.

require("dotenv").config({ quiet: true });
const assert = require("node:assert/strict");
const app = require("../index");
const { database, systemDatabase } = require("../database/database");

const parseCookie = (res) => res.headers.get("set-cookie")?.split(";")[0];

// Doi nhan bao mat cua 1 hop dong. Bang contracts co trigger kiem toan
// (20261109_contract_mac_assignment.sql) bat buoc moi lan doi security_level_id
// phai di kem actor + ly do, qua 2 bien phien app.mac_actor_id/app.mac_change_reason
// - dung set_config(..., true) de set kieu "SET LOCAL" (chi co hieu luc trong
// dung 1 transaction nay), tranh lam ro ri sang cac cau lenh khac dang dung
// chung connection pool.
const setContractLevel = async (contractId, levelId, actorId, reason) => {
  const client = await systemDatabase.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.mac_actor_id', $1, true)", [String(actorId)]);
    await client.query("SELECT set_config('app.mac_change_reason', $1, true)", [reason]);
    await client.query("UPDATE contracts SET security_level_id=$1 WHERE id=$2", [levelId, contractId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

const main = async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  assert.ok(adminEmail && adminPassword, "Can ADMIN_EMAIL/ADMIN_PASSWORD trong .env de chay script nay");

  try {
    await scenario1_unauthorizedAccess(baseUrl, adminEmail, adminPassword);
    await scenario2_reuseRevokedSession(baseUrl, adminEmail, adminPassword);
    await scenario3_bruteForceLockout(baseUrl, adminEmail, adminPassword);
    console.log("\nPASS: ca 3 tinh huong tan cong gia lap deu bi he thong chan dung.");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await systemDatabase.end();
  }
};

// ---------------------------------------------------------------------------
// 1) Truy cap trai quyen (vi pham MAC)
// ---------------------------------------------------------------------------
const scenario1_unauthorizedAccess = async (baseUrl, email, password) => {
  console.log("\n[1] Truy cap trai quyen (MAC) ...");

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, deviceId: "attack-sim-mac", deviceType: "PC" }),
  });
  assert.equal(login.status, 200, "Dang nhap admin that bai, khong the chay tiep tinh huong 1");
  const { accessToken } = (await login.json()).data;
  const cookie = parseCookie(login);

  const adminRow = (await systemDatabase.query(
    `SELECT id, security_level_id FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1`,
    [email],
  )).rows[0];
  assert.ok(adminRow, "Khong tim thay tai khoan admin trong CSDL");
  const originalLevelId = adminRow.security_level_id;

  const lowest = (await systemDatabase.query(
    "SELECT id FROM security_levels ORDER BY rank ASC LIMIT 1",
  )).rows[0];
  const highest = (await systemDatabase.query(
    "SELECT id FROM security_levels ORDER BY rank DESC LIMIT 1",
  )).rows[0];
  const anyContract = (await systemDatabase.query(
    "SELECT id, security_level_id FROM contracts ORDER BY id LIMIT 1",
  )).rows[0];
  assert.ok(anyContract, "Can it nhat 1 hop dong co san trong CSDL de test");
  const originalContractLevelId = anyContract.security_level_id;

  try {
    // Gia lap: tam ha nhan bao mat cua chinh tai khoan dang dung xuong muc thap
    // nhat (PUBLIC), va nang nhan cua 1 hop dong bat ky len muc cao nhat
    // (RESTRICTED) - y nhu mot tai khoan it quyen hon dang co gang truy cap
    // hop dong "mat" hon minh. Middleware MAC (enforceContractAccess) luon
    // doc security_level_id MOI NHAT tu CSDL cho moi request, khong tin vao du
    // lieu trong access token, nen thao tac nay co hieu luc ngay lap tuc ma
    // khong can dang nhap lai.
    await systemDatabase.query("UPDATE users SET security_level_id=$1 WHERE id=$2", [
      lowest.id,
      adminRow.id,
    ]);
    await setContractLevel(anyContract.id, highest.id, adminRow.id, "kiem thu mo phong tan cong MAC");

    const attempt = await fetch(`${baseUrl}/contracts/${anyContract.id}`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(attempt.status, 403, "MAC phai tu choi truy cap hop dong co nhan cao hon");
    console.log(`    -> GET /contracts/${anyContract.id} voi nhan PUBLIC trong khi hop dong la RESTRICTED bi chan: HTTP ${attempt.status} (dung ky vong)`);
  } finally {
    // Khoi phuc dung nhan bao mat ban dau cua ca tai khoan lan hop dong,
    // khong de lai anh huong gi tren du lieu that.
    await systemDatabase.query("UPDATE users SET security_level_id=$1 WHERE id=$2", [
      originalLevelId,
      adminRow.id,
    ]);
    await setContractLevel(anyContract.id, originalContractLevelId, adminRow.id, "khoi phuc nhan sau kiem thu mo phong tan cong MAC");
    await fetch(`${baseUrl}/auth/logout`, { method: "POST", headers: { cookie } });
  }
};

// ---------------------------------------------------------------------------
// 2) Dung lai refresh token cua phien da bi thu hoi
// ---------------------------------------------------------------------------
const scenario2_reuseRevokedSession = async (baseUrl, email, password) => {
  console.log("\n[2] Dung lai phien da bi thu hoi ...");

  const loginA = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, deviceId: "attack-sim-device-A", deviceType: "PC" }),
  });
  assert.equal(loginA.status, 200);
  const cookieA = parseCookie(loginA);
  assert.ok(cookieA?.startsWith("refreshToken="), "Thieu cookie refreshToken o lan dang nhap A");

  // Tai khoan nhan vien/quan tri chi duoc hoat dong tren 1 thiet bi: dang nhap
  // lan thu 2 (gia lap "thiet bi khac") se tu dong thu hoi phien A ngay lap tuc.
  const loginB = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, deviceId: "attack-sim-device-B", deviceType: "PC" }),
  });
  assert.equal(loginB.status, 200);
  const cookieB = parseCookie(loginB);

  try {
    // Ke tan cong gia su lay duoc cookie/refresh token cua phien A (vi du qua
    // mot thiet bi cu bi mat) va co dung lai no sau khi phien A da bi thu hoi.
    const replay = await fetch(`${baseUrl}/auth/refresh-token`, {
      method: "POST",
      headers: { cookie: cookieA },
    });
    assert.equal(replay.status, 401, "He thong phai tu choi refresh token cua phien da bi thu hoi");
    console.log(`    -> Dung lai refresh token cua phien A (da bi thu hoi) bi chan: HTTP ${replay.status} (dung ky vong)`);
  } finally {
    await fetch(`${baseUrl}/auth/logout`, { method: "POST", headers: { cookie: cookieB } });
  }
};

// ---------------------------------------------------------------------------
// 3) Do mat khau (brute-force) cho toi khi tai khoan bi khoa
// ---------------------------------------------------------------------------
const scenario3_bruteForceLockout = async (baseUrl, email, password) => {
  console.log("\n[3] Do mat khau (brute-force) ...");
  const maxAttempts = Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS || 5);

  try {
    let lastStatus;
    for (let i = 1; i <= maxAttempts; i += 1) {
      const attempt = await fetch(`${baseUrl}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          password: `wrong-password-attempt-${i}`,
          deviceId: "attack-sim-bruteforce",
          deviceType: "PC",
        }),
      });
      lastStatus = attempt.status;
      const isLastAttempt = i === maxAttempts;
      assert.equal(
        attempt.status,
        isLastAttempt ? 423 : 401,
        `Lan thu ${i}/${maxAttempts}: ky vong HTTP ${isLastAttempt ? 423 : 401}, nhan duoc ${attempt.status}`,
      );
    }
    console.log(`    -> Sau ${maxAttempts} lan sai mat khau lien tiep, tai khoan bi khoa: HTTP ${lastStatus} (dung ky vong)`);

    // Chung minh khoa that: ngay ca khi go DUNG mat khau trong luc dang bi
    // khoa, he thong van phai tu choi (khong cho "may man" vuot qua).
    const correctWhileLocked = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, deviceId: "attack-sim-bruteforce", deviceType: "PC" }),
    });
    assert.equal(correctWhileLocked.status, 423, "Tai khoan dang khoa phai tu choi ca khi dung mat khau");
    console.log(`    -> Dung dung mat khau trong luc dang bi khoa van bi tu choi: HTTP ${correctWhileLocked.status} (dung ky vong)`);
  } finally {
    // Don dep: day la tinh huong DUY NHAT trong script lam thay doi trang thai
    // khoa that su cua tai khoan dung chung cho ca script -> luon mo khoa lai
    // o day du test pass hay fail, de khong lam gian doan cac lan chay sau.
    await systemDatabase.query(
      `UPDATE users SET is_locked=FALSE, failed_login_attempts=0, locked_until=NULL
       WHERE LOWER(email)=LOWER($1)`,
      [email],
    );
  }
};

main().catch(async (error) => {
  console.error("FAIL:", error.message);
  await systemDatabase.end().catch(() => undefined);
  process.exitCode = 1;
});
