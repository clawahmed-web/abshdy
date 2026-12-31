import { after, before, test } from "node:test";
import { createHash, scrypt, timingSafeEqual } from "node:crypto";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { access, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startServer } from "../server.mjs";
import { collectPackageFiles, createZipArchive, crc32, findPotentialSecret, listZipEntryNames, readZipEntries } from "../scripts/package.mjs";
import { verifyBackupArchive } from "../scripts/restore-drill.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

let app;
let baseUrl;
let dataDir;
let cookie = "";
let conversationId = "";
let deviceId = "";
let deviceToken = "";
const ownerPassword = "abshdy-test-owner-password";
const deriveScrypt = (password, salt) => new Promise((resolve, reject) => {
  scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
});

before(async () => {
  process.env.OLLAMA_URL = "http://127.0.0.1:1";
  dataDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-v120-test-"));
  app = await startServer({ dataDir, host: "127.0.0.1", port: 0 });
  baseUrl = "http://127.0.0.1:" + app.address.port;
});

after(async () => {
  if (app?.server?.listening) await new Promise(resolve => app.server.close(resolve));
});

async function request(pathname, options = {}, authenticated = true) {
  const headers = { ...(options.headers || {}) };
  if (authenticated && cookie) headers.Cookie = cookie;
  const response = await fetch(baseUrl + pathname, { ...options, headers });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return response;
}

async function jsonRequest(pathname, method, body, authenticated = true, extraHeaders = {}) {
  return request(pathname, {
    method,
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: JSON.stringify(body)
  }, authenticated);
}

test("serves the responsive entry page with security headers", async () => {
  const response = await request("/", {}, false);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "same-origin");
  const policy = response.headers.get("content-security-policy");
  assert.match(policy, /default-src 'self'/);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /base-uri 'self'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/);
  const html = await response.text();
  assert.match(html, /Abshdy AI/);
  assert.match(html, /option value="dba">DBA \/ SQL/);
  assert.match(html, /id="dba-review-tools"/);
  assert.match(html, /id="sql-review-form"/);
  assert.match(html, /data-i18n="sqlReviewIntro"/);
  assert.match(html, /id="plan-review-form"/);
  assert.match(html, /id="db-error-form"/);
  assert.match(html, /id="extrude-surface-selection"/);
  assert.match(html, /id="mesh-extrusion-height"/);
  assert.match(html, /id="box-dimension-controls"[^>]*hidden/);
  assert.match(html, /data-i18n="boxDimensions"/);
  assert.match(html, /id="box-width"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="box-height"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="box-depth"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="sphere-dimension-controls"[^>]*hidden/);
  assert.match(html, /id="sphere-diameter-x"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="sphere-diameter-y"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="sphere-diameter-z"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /data-i18n="objUnitsHint"/);
  const appScriptResponse = await request("/app.js", {}, false);
  assert.equal(appScriptResponse.status, 200);
  const appScriptPayload = await appScriptResponse.text();
  assert.match(appScriptPayload, /objUnitsHint:/);
  assert.match(appScriptPayload, /OBJ exports use the scene axes and millimeter dimensions\./);
  assert.match(appScriptPayload, /تصدير OBJ يحفظ محاور المشهد وأبعاده بالملليمتر/);
  assert.match(html, /id="cylinder-dimension-controls"[^>]*hidden/);
  assert.match(html, /id="cylinder-diameter-x"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="cylinder-height-y"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="cylinder-diameter-z"[^>]*min="0\.5"[^>]*max="1000"/);
  assert.match(html, /id="mesh-canvas"[^>]*tabindex="0"[^>]*aria-describedby="canvas-hint"/);
  assert.match(html, /id="preview-zoom"[^>]*type="range"[^>]*min="50"[^>]*max="200"/);
  assert.match(html, /id="reset-preview-view"/);
  assert.match(html, /id="auth-password-hint"/);
  assert.match(html, /id="toggle-auth-password"/);
  const passwordInput = html.match(/<input id="auth-password"([^>]*)>/)?.[1] || "";
  assert.doesNotMatch(passwordInput, /\b(required|minlength)\b/i);
  assert.match(appScriptPayload, /\$\("auth-password"\)\.required = !setup;/);
  assert.match(appScriptPayload, /\$\("auth-password"\)\.minLength = setup \? 0 : 12;/);
  assert.match(appScriptPayload, /if \(setup\) body\.name = \$\("auth-name"\)\.value \|\| "Owner";\s*else body\.password = \$\("auth-password"\)\.value;/);
  assert.match(html, /id="library-retention-note"/);
  assert.match(html, /id="ocr-batch-input"[^>]*multiple/);
  assert.match(html, /id="ocr-batch-status"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /data-i18n="ocrBatchLimit"/);
  assert.match(html, /id="image-preview"[^>]*alt=/);
  assert.match(html, /id="remove-image"[^>]*type="button"/);
  assert.match(html, /id="image-progress-status"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="image-progress"[^>]*aria-hidden="true"/);
  assert.match(html, /data-i18n="sandboxCodeNote"/);
  assert.match(html, /id="local-only-settings"/);
  const previewWorkflow = await readFile(path.join(repositoryRoot, ".github/workflows/preview.yml"), "utf8");
  assert.match(previewWorkflow, /publish-preview:/);
  assert.match(previewWorkflow, /Abshdy-Android-preview\.apk/);
  assert.match(previewWorkflow, /Abshdy-V120-source\.zip/);
  assert.match(previewWorkflow, /merge-multiple: true/);
  assert.match(previewWorkflow, /mv release-assets\/app-connected\.apk release-assets\/Abshdy-Android-preview\.apk/);
  assert.doesNotMatch(previewWorkflow, /mv release-assets\/app-debug\.apk/);
  assert.match(previewWorkflow, /gh release create "\$tag" release-assets\/Abshdy-Android-preview\.apk release-assets\/Abshdy-V120-source\.zip release-assets\/SHA256SUMS\.txt/);
  assert.match(previewWorkflow, /--latest/);
  assert.doesNotMatch(html, /id="paid-form"|id="provider-key"/);
  const appScript = await readFile(path.join(repositoryRoot, "web/app.js"), "utf8");
  const runHandler = appScript.indexOf('$("run-code").addEventListener');
  const runConfirmation = appScript.indexOf('window.confirm(t("sandboxConfirm"))', runHandler);
  const executeRequest = appScript.indexOf('api("/api/execute"', runHandler);
  assert.ok(runHandler >= 0 && runConfirmation > runHandler && executeRequest > runConfirmation);
  assert.match(appScript, /sandboxResultSource/);
  assert.match(appScript, /libraryRetentionNote:\s*"صور الشات وOCR و3D/);
  assert.match(appScript, /libraryRetentionNote:\s*"Images used in chat, OCR, and 3D/);
  assert.match(appScript, /api\("\/api\/ocr\/pdf"/);
  assert.match(appScript, /ocrBatchProgress/);
  assert.match(appScript, /URL\.createObjectURL\(file\)/);
  assert.match(appScript, /URL\.revokeObjectURL/);
  assert.match(appScript, /imageReadProgress/);
  assert.match(appScript, /meshReferenceAlt/);
  assert.match(appScript, /photoLoading/);
  assert.match(appScript, /getBoxDimensions, setBoxDimensions/);
  assert.match(appScript, /boxResized:\s*"تم تعديل أبعاد الصندوق\."/);
  assert.match(appScript, /boxResized:\s*"Box dimensions updated\."/);
  assert.match(appScript, /getSphereDimensions, setSphereDimensions/);
  assert.match(appScript, /sphereResized:\s*"تم تعديل أبعاد الكرة\."/);
  assert.match(appScript, /sphereResized:\s*"Sphere dimensions updated\."/);
  assert.match(appScript, /getCylinderDimensions, setCylinderDimensions/);
  assert.match(appScript, /cylinderResized:\s*"تم تعديل أبعاد الأسطوانة\."/);
  assert.match(appScript, /cylinderResized:\s*"Cylinder dimensions updated\."/);
  assert.match(appScript, /localOnlyTitle/);
  assert.doesNotMatch(appScript, /paid-form|provider-key|paidEnabled:\s*true/);
  const sqlHandlerStart = appScript.indexOf('$("sql-review-form").addEventListener');
  const sqlHandlerEnd = appScript.indexOf('$("plan-review-form").addEventListener', sqlHandlerStart);
  assert.ok(sqlHandlerStart >= 0 && sqlHandlerEnd > sqlHandlerStart);
  assert.match(appScript.slice(sqlHandlerStart, sqlHandlerEnd), /reviewSql\(/);
  assert.doesNotMatch(appScript.slice(sqlHandlerStart, sqlHandlerEnd), /api\(/);
  for (const modulePath of ["/sql-review.js", "/db-diagnostics.js"]) {
    const moduleResponse = await request(modulePath, {}, false);
    assert.equal(moduleResponse.status, 200);
    assert.match(moduleResponse.headers.get("content-type"), /javascript/);
  }
  const planHandlerStart = appScript.indexOf('$("plan-review-form").addEventListener');
  const errorHandlerStart = appScript.indexOf('$("db-error-form").addEventListener');
  const diagnosticHandlersEnd = appScript.indexOf("function newMeshObjectId", planHandlerStart);
  assert.ok(planHandlerStart >= 0 && errorHandlerStart > planHandlerStart && diagnosticHandlersEnd > errorHandlerStart);
  const diagnosticHandlers = appScript.slice(planHandlerStart, diagnosticHandlersEnd);
  assert.match(diagnosticHandlers, /reviewExecutionPlan\(/);
  assert.match(diagnosticHandlers, /diagnoseDatabaseError\(/);
  assert.doesNotMatch(diagnosticHandlers, /api\(|fetch\(/);
});

test("reports local hardware and Ollama availability without exposing secrets", async () => {
  const response = await request("/api/status", {}, false);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.online, false);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "same-origin");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(data.hardware.totalRamGb > 0);
  assert.ok(data.hardware.cpuThreads > 0);
  assert.ok(data.hardware.hostRamGb >= data.hardware.totalRamGb);
  assert.ok(["system", "container"].includes(data.hardware.memorySource));
  assert.ok(data.hardware.cpuQuotaCores === null || data.hardware.cpuQuotaCores > 0);
  assert.equal(data.hardware.vramSource, data.hardware.vramGb === null ? null : "nvidia-smi");
  assert.ok(["low-end", "balanced", "high-memory", "high-vram"].includes(data.hardware.profile));
  assert.ok(["unknown", "below-reference", "reference-or-higher"].includes(data.hardware.imageToMeshProfile));
  assert.equal(typeof data.hardware.imageToMeshRamConstrained, "boolean");
  assert.ok(["gpu-vram", "system-ram", "unknown"].includes(data.recommendationFit.basis));
  assert.equal(data.recommendationFit.advisory, true);
  assert.ok(data.recommendationFit.budgetBytes >= 0);
  assert.equal(data.settings.paidEnabled, false);
});


test("runs authenticated local image-to-3D reconstruction without persisting the image", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-mesh-api-"));
  const calls = [];
  const mock = await startServer({
    dataDir: path.join(root, "data"),
    host: "127.0.0.1",
    port: 0,
    imageToMeshRunner: async (bytes, mimeType) => {
      calls.push({ bytes: Buffer.from(bytes), mimeType });
      return {
        mesh: Buffer.from("# local fixture\nv 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 2 3\nf 1 4 2\nf 2 4 3\nf 3 4 1\n"),
        compute: "cpu",
        inferenceDurationMs: 1234
      };
    }
  });
  const base = "http://127.0.0.1:" + mock.address.port;
  const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  const payload = { mimeType: "image/png", data: bytes.toString("base64") };
  try {
    const anonymous = await fetch(base + "/api/mesh/reconstruct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    assert.equal(anonymous.status, 401);
    assert.deepEqual(calls, []);

    const setup = await fetch(base + "/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Mesh owner", password: ownerPassword })
    });
    assert.equal(setup.status, 201);
    const session = setup.headers.get("set-cookie").split(";")[0];

    const invalid = await fetch(base + "/api/mesh/reconstruct", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: session },
      body: JSON.stringify({ mimeType: "image/gif", data: payload.data })
    });
    assert.equal(invalid.status, 415);
    assert.deepEqual(calls, []);

    const response = await fetch(base + "/api/mesh/reconstruct", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: session },
      body: JSON.stringify(payload)
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-disposition"), /abshdy-reconstruction\.obj/);
    assert.equal(response.headers.get("x-abshdy-3d-engine"), "TripoSR");
    assert.equal(response.headers.get("x-abshdy-compute"), "cpu");
    assert.equal(response.headers.get("x-abshdy-3d-inference-ms"), "1234");
    assert.match(await response.text(), /^# local fixture/m);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].mimeType, "image/png");
    assert.deepEqual(calls[0].bytes, bytes);
    const saved = await readFile(path.join(root, "data", "store.json"), "utf8");
    assert.equal(saved.includes(payload.data), false);
  } finally {
    if (mock.server.listening) await new Promise(resolve => mock.server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("allows only one simultaneous first-owner setup", async () => {
  const fs = await import("node:fs/promises");
  const setupDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-owner-setup-race-"));
  const setupApp = await startServer({ dataDir: setupDir, host: "127.0.0.1", port: 0 });
  const base = "http://127.0.0.1:" + setupApp.address.port;
  try {
    const attempts = await Promise.all(["First owner", "Racing owner"].map(name => fetch(base + "/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password: ownerPassword })
    })));
    const statuses = attempts.map(response => response.status).sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);
    const results = await Promise.all(attempts.map(response => response.json()));
    const created = results.find((_, index) => attempts[index].status === 201);
    assert.equal(created.user.role, "owner");
    const stored = JSON.parse(await readFile(path.join(setupDir, "store.json"), "utf8"));
    assert.equal(stored.users.length, 1);
    const savedUser = stored.users[0];
    const serialized = JSON.stringify(stored);
    const salt = Buffer.from(savedUser.salt, "base64");
    const passwordHash = Buffer.from(savedUser.passwordHash, "base64");
    assert.equal(salt.length, 16);
    assert.equal(passwordHash.length, 64);
    assert.equal(salt.toString("base64"), savedUser.salt);
    assert.equal(passwordHash.toString("base64"), savedUser.passwordHash);
    const correctKey = await deriveScrypt(ownerPassword, salt);
    const wrongKey = await deriveScrypt(ownerPassword + "-wrong", salt);
    assert.equal(correctKey.length, passwordHash.length);
    assert.equal(timingSafeEqual(correctKey, passwordHash), true);
    assert.equal(timingSafeEqual(wrongKey, passwordHash), false);
    const validLogin = await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ownerPassword })
    });
    const invalidLogin = await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ownerPassword + "-wrong" })
    });
    assert.equal(validLogin.status, 200);
    assert.equal(invalidLogin.status, 401);
    assert.equal(Object.hasOwn(savedUser, "password"), false);
    assert.ok(!serialized.includes(ownerPassword));
  } finally {
    if (setupApp.server.listening) await new Promise(resolve => setupApp.server.close(resolve));
    await fs.rm(setupDir, { recursive: true, force: true });
  }
});

test("allows temporary passwordless owner setup on loopback and password recovery", async () => {
  const setupDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-passwordless-owner-"));
  const setupApp = await startServer({ dataDir: setupDir, host: "127.0.0.1", port: 0 });
  const base = "http://127.0.0.1:" + setupApp.address.port;
  try {
    const setup = await fetch(base + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Temporary owner", username: "temporary-owner" })
    });
    assert.equal(setup.status, 201);
    const result = await setup.json();
    assert.equal(result.passwordlessSetup, true);
    assert.equal(result.user.role, "owner");
    assert.match(result.recoveryCode, /^[A-Za-z0-9_-]{32,}$/);
    assert.match(setup.headers.get("set-cookie"), /^abshdy_session=/);

    const saved = await readFile(path.join(setupDir, "store.json"), "utf8");
    const store = JSON.parse(saved);
    assert.equal(store.users.length, 1);
    assert.equal(saved.includes(result.recoveryCode), false);
    assert.equal((await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "temporary-owner", password: "" })
    })).status, 401);

    const recovery = await fetch(base + "/api/auth/recover", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "temporary-owner", recoveryCode: result.recoveryCode, newPassword: ownerPassword })
    });
    assert.equal(recovery.status, 200);
    const login = await fetch(base + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "temporary-owner", password: ownerPassword })
    });
    assert.equal(login.status, 200);

    const secondSetup = await fetch(base + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Second owner", username: "second-owner" })
    });
    assert.equal(secondSetup.status, 409);
  } finally {
    if (setupApp.server.listening) await new Promise(resolve => setupApp.server.close(resolve));
    await rm(setupDir, { recursive: true, force: true });
  }
});

test("creates the first owner and restricts anonymous conversation access", async () => {
  const beforeSetup = await request("/api/auth/me", {}, false);
  assert.equal((await beforeSetup.json()).setupRequired, true);
  const weakPassword = await jsonRequest("/api/auth/setup", "POST", {
    name: "Test Owner", password: "short"
  }, false);
  assert.equal(weakPassword.status, 400);
  assert.match((await weakPassword.json()).error, /at least 12 characters/);
  const setup = await jsonRequest("/api/auth/setup", "POST", {
    name: "Test Owner", password: ownerPassword
  }, false);
  assert.equal(setup.status, 201);
  const setupCookie = setup.headers.get("set-cookie");
  assert.match(setupCookie, /; Path=\//);
  assert.match(setupCookie, /; HttpOnly(?:;|$)/);
  assert.match(setupCookie, /; SameSite=Strict(?:;|$)/);
  assert.match(setupCookie, /; Max-Age=28800(?:;|$)/);
  assert.doesNotMatch(setupCookie, /; Secure(?:;|$)/i);
  assert.doesNotMatch(setupCookie, /; Domain=/i);
  const owner = await setup.json();
  assert.equal(owner.user.role, "owner");
  assert.match(cookie, /^abshdy_session=/);
  const unauth = await request("/api/conversations", {}, false);
  assert.equal(unauth.status, 401);
  const secondSetup = await jsonRequest("/api/auth/setup", "POST", {
    name: "Second", password: ownerPassword
  }, false);
  assert.equal(secondSetup.status, 409);
  const badLogin = await jsonRequest("/api/auth/login", "POST", { password: "wrong-password" }, false);
  assert.equal(badLogin.status, 401);
  const logout = await jsonRequest("/api/auth/logout", "POST", {});
  assert.equal(logout.status, 200);
  const clearedCookie = logout.headers.get("set-cookie");
  assert.match(clearedCookie, /; Path=\//);
  assert.match(clearedCookie, /; HttpOnly(?:;|$)/);
  assert.match(clearedCookie, /; SameSite=Strict(?:;|$)/);
  assert.match(clearedCookie, /; Max-Age=0(?:;|$)/);
  assert.doesNotMatch(clearedCookie, /; Secure(?:;|$)/i);
  assert.doesNotMatch(clearedCookie, /; Domain=/i);
  const signedOut = await request("/api/conversations", {}, false);
  assert.equal(signedOut.status, 401);
  const login = await jsonRequest("/api/auth/login", "POST", { password: ownerPassword }, false);
  assert.equal(login.status, 200);
  const loginCookie = login.headers.get("set-cookie");
  assert.match(loginCookie, /; Path=\//);
  assert.match(loginCookie, /; HttpOnly(?:;|$)/);
  assert.match(loginCookie, /; SameSite=Strict(?:;|$)/);
  assert.match(loginCookie, /; Max-Age=28800(?:;|$)/);
  assert.doesNotMatch(loginCookie, /; Secure(?:;|$)/i);
});

test("owner-created accounts have named logins, isolated data, and revocable sessions", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-multi-user-"));
  const isolated = await startServer({ dataDir: root, host: "127.0.0.1", port: 0 });
  const url = "http://127.0.0.1:" + isolated.address.port;
  const password = "abshdy-member-test-password";
  const send = (pathname, method = "GET", body, session = "") => fetch(url + pathname, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Cookie: session } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  try {
    const setup = await send("/api/auth/setup", "POST", {
      name: "Workspace Owner", username: "owner.one", password: ownerPassword
    });
    assert.equal(setup.status, 201);
    const ownerCookie = setup.headers.get("set-cookie").split(";")[0];
    const created = await send("/api/admin/users", "POST", {
      name: "Private Member", username: "member.one", password
    }, ownerCookie);
    assert.equal(created.status, 201);
    const member = (await created.json()).user;
    assert.equal(member.username, "member.one");
    assert.equal(member.role, "member");
    assert.equal(member.active, true);
    assert.equal(Object.hasOwn(member, "passwordHash"), false);
    assert.equal((await send("/api/admin/users", "POST", {
      name: "Duplicate", username: "MEMBER.ONE", password
    }, ownerCookie)).status, 409);

    const passwordOnly = await send("/api/auth/login", "POST", { password: ownerPassword });
    assert.equal(passwordOnly.status, 401);
    const memberLogin = await send("/api/auth/login", "POST", {
      username: "MEMBER.ONE", password
    });
    assert.equal(memberLogin.status, 200);
    const memberCookie = memberLogin.headers.get("set-cookie").split(";")[0];
    assert.equal((await memberLogin.json()).user.role, "member");
    assert.equal((await send("/api/admin/users", "GET", undefined, memberCookie)).status, 403);
    assert.equal((await send("/api/admin/users", "POST", {
      name: "Unauthorized", username: "unauthorized", password
    }, memberCookie)).status, 403);
    assert.equal((await send("/api/admin/settings", "GET", undefined, memberCookie)).status, 403);
    assert.equal((await send("/api/execute", "POST", { language: "javascript", source: "1 + 1" }, memberCookie)).status, 403);

    const memberProjectResponse = await send("/api/projects", "POST", { name: "Member project" }, memberCookie);
    assert.equal(memberProjectResponse.status, 201);
    const memberProject = (await memberProjectResponse.json()).project;
    const memberConversationResponse = await send("/api/conversations", "POST", {
      title: "Member private chat", projectId: memberProject.id
    }, memberCookie);
    assert.equal(memberConversationResponse.status, 201);
    const memberConversation = (await memberConversationResponse.json()).conversation;
    const memberRuleResponse = await send("/api/library/rules", "POST", {
      content: "Private member rule", projectId: memberProject.id
    }, memberCookie);
    assert.equal(memberRuleResponse.status, 201);
    const memberRule = (await memberRuleResponse.json()).rule;

    const ownerConversationResponse = await send("/api/conversations", "POST", { title: "Owner private chat" }, ownerCookie);
    assert.equal(ownerConversationResponse.status, 201);
    const ownerConversation = (await ownerConversationResponse.json()).conversation;
    assert.deepEqual((await (await send("/api/conversations", "GET", undefined, ownerCookie)).json())
      .conversations.map(item => item.id), [ownerConversation.id]);
    assert.equal((await send("/api/conversations/" + memberConversation.id, "GET", undefined, ownerCookie)).status, 404);
    assert.equal((await send("/api/conversations/" + ownerConversation.id, "GET", undefined, memberCookie)).status, 404);
    assert.deepEqual((await (await send("/api/projects", "GET", undefined, ownerCookie)).json())
      .projects.map(item => item.id), []);
    assert.equal((await send("/api/library/rules/" + memberRule.id, "GET", undefined, ownerCookie)).status, 404);
    assert.deepEqual((await (await send("/api/library", "GET", undefined, ownerCookie)).json()).rules, []);

    const transfer={format:"abshdy-chat-v1",messages:[{role:"user",text:"مرحبا"},{role:"assistant",text:"أهلا"}]};
    assert.equal((await send("/api/conversations/import-transfer","POST",transfer)).status,401);
    assert.equal((await send("/api/conversations/import-transfer","POST",{...transfer,userId:member.id},ownerCookie)).status,400);
    const importedResponse=await send("/api/conversations/import-transfer","POST",transfer,memberCookie);
    assert.equal(importedResponse.status,201);
    const imported=(await importedResponse.json()).conversation;
    assert.deepEqual(imported.messages.map(m=>({role:m.role,text:m.content})),transfer.messages);
    assert.equal(imported.userId,member.id);
    assert.equal((await send("/api/conversations/"+imported.id,"GET",undefined,ownerCookie)).status,404);
    assert.equal((await send("/api/conversations/"+memberConversation.id,"GET",undefined,memberCookie)).status,200);
    const disabled = await send("/api/admin/users/" + member.id, "PATCH", { enabled: false }, ownerCookie);
    assert.equal(disabled.status, 200);
    assert.equal((await disabled.json()).user.active, false);
    assert.equal((await send("/api/projects", "GET", undefined, memberCookie)).status, 401);
    const disabledLogin = await send("/api/auth/login", "POST", { username: "member.one", password });
    assert.equal(disabledLogin.status, 401);
    const reenabled = await send("/api/admin/users/" + member.id, "PATCH", { enabled: true }, ownerCookie);
    assert.equal((await reenabled.json()).user.active, true);

    const saved = JSON.parse(await readFile(path.join(root, "store.json"), "utf8"));
    assert.equal(saved.users.length, 2);
    assert.equal(saved.users.find(item => item.id === member.id).password, undefined);
    assert.ok(!JSON.stringify(saved.users).includes(password));
  } finally {
    if (isolated.server.listening) await new Promise(resolve => isolated.server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("password changes and recovery rotate one-time codes and invalidate old sessions", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-password-recovery-"));
  const isolated = await startServer({ dataDir: root, host: "127.0.0.1", port: 0 });
  const url = "http://127.0.0.1:" + isolated.address.port;
  const send = (pathname, method = "GET", body, session = "") => fetch(url + pathname, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(session ? { Cookie: session } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const recover = (username, code, newPassword) => send("/api/auth/recover", "POST", {
    username, recoveryCode: code, newPassword
  });
  try {
    const setupResponse = await send("/api/auth/setup", "POST", {
      name: "Recovery Owner", username: "owner.recovery", password: ownerPassword
    });
    assert.equal(setupResponse.status, 201);
    const setup = await setupResponse.json();
    const setupCode = setup.recoveryCode;
    const setupCookie = setupResponse.headers.get("set-cookie").split(";")[0];
    assert.equal(setupCode.length, 43);
    let stored = JSON.parse(await readFile(path.join(root, "store.json"), "utf8"));
    assert.ok(stored.users[0].recoveryCodeHash);
    assert.equal(JSON.stringify(stored).includes(setupCode), false);

    const secondLogin = await send("/api/auth/login", "POST", { username: "owner.recovery", password: ownerPassword });
    assert.equal(secondLogin.status, 200);
    const secondCookie = secondLogin.headers.get("set-cookie").split(";")[0];
    assert.equal((await send("/api/auth/password/change", "POST", {
      currentPassword: "wrong current password", newPassword: "abshdy-new-owner-password"
    }, setupCookie)).status, 401);
    assert.equal((await send("/api/auth/password/change", "POST", {
      currentPassword: ownerPassword, newPassword: "short"
    }, setupCookie)).status, 400);

    const changedResponse = await send("/api/auth/password/change", "POST", {
      currentPassword: ownerPassword, newPassword: "abshdy-new-owner-password"
    }, setupCookie);
    assert.equal(changedResponse.status, 200);
    const changed = await changedResponse.json();
    const changedCookie = changedResponse.headers.get("set-cookie").split(";")[0];
    assert.notEqual(changed.recoveryCode, setupCode);
    assert.equal((await (await send("/api/auth/me", "GET", undefined, changedCookie)).json()).authenticated, true);
    assert.equal((await (await send("/api/auth/me", "GET", undefined, secondCookie)).json()).authenticated, false);
    assert.equal((await (await send("/api/auth/me", "GET", undefined, setupCookie)).json()).authenticated, false);

    const invalidKnown = await recover("owner.recovery", setupCode, "abshdy-invalid-password");
    const invalidKnownBody = await invalidKnown.json();
    const invalidUnknown = await recover("not-an-account", setupCode, "abshdy-invalid-password");
    const invalidUnknownBody = await invalidUnknown.json();
    assert.equal(invalidKnown.status, 200);
    assert.equal(invalidUnknown.status, 200);
    assert.equal(invalidKnownBody.message, invalidUnknownBody.message);
    assert.notEqual(invalidKnownBody.recoveryCode, invalidUnknownBody.recoveryCode);
    assert.equal((await send("/api/auth/login", "POST", { username: "owner.recovery", password: "abshdy-invalid-password" })).status, 401);

    const recoveredResponse = await recover("owner.recovery", changed.recoveryCode, "abshdy-recovered-password");
    assert.equal(recoveredResponse.status, 200);
    const recovered = await recoveredResponse.json();
    assert.equal((await (await send("/api/auth/me", "GET", undefined, changedCookie)).json()).authenticated, false);
    assert.equal((await send("/api/auth/login", "POST", { username: "owner.recovery", password: "abshdy-new-owner-password" })).status, 401);
    const recoveredLogin = await send("/api/auth/login", "POST", {
      username: "owner.recovery", password: "abshdy-recovered-password"
    });
    assert.equal(recoveredLogin.status, 200);
    const recoveredCookie = recoveredLogin.headers.get("set-cookie").split(";")[0];
    assert.notEqual(recovered.recoveryCode, changed.recoveryCode);

    const rotated = await send("/api/auth/recovery-code", "POST", {
      currentPassword: "abshdy-recovered-password"
    }, recoveredCookie);
    assert.equal(rotated.status, 200);
    const rotatedCode = (await rotated.json()).recoveryCode;
    const memberResponse = await send("/api/admin/users", "POST", {
      name: "Recovery Member", username: "member.recovery", password: "abshdy-member-old-password"
    }, recoveredCookie);
    assert.equal(memberResponse.status, 201);
    const member = await memberResponse.json();
    const memberCode = member.recoveryCode;
    assert.equal(memberCode.length, 43);

    const ownerIssuedCodeResponse = await send("/api/admin/users/" + member.user.id + "/recovery-code", "POST", {}, recoveredCookie);
    assert.equal(ownerIssuedCodeResponse.status, 200);
    const ownerIssuedCode = (await ownerIssuedCodeResponse.json()).recoveryCode;
    assert.notEqual(ownerIssuedCode, memberCode);
    assert.equal((await recover("member.recovery", memberCode, "abshdy-member-reset-password")).status, 200);
    assert.equal((await send("/api/auth/login", "POST", {
      username: "member.recovery", password: "abshdy-member-reset-password"
    })).status, 401);
    const memberResetResponse = await recover("member.recovery", ownerIssuedCode, "abshdy-member-reset-password");
    assert.equal(memberResetResponse.status, 200);
    const memberLogin = await send("/api/auth/login", "POST", {
      username: "member.recovery", password: "abshdy-member-reset-password"
    });
    assert.equal(memberLogin.status, 200);
    assert.ok(rotatedCode);

    stored = JSON.parse(await readFile(path.join(root, "store.json"), "utf8"));
    const serialized = JSON.stringify(stored);
    for (const secret of [setupCode, changed.recoveryCode, recovered.recoveryCode, rotatedCode, memberCode, ownerIssuedCode,
      ownerPassword, "abshdy-new-owner-password", "abshdy-recovered-password", "abshdy-member-old-password", "abshdy-member-reset-password"]) {
      assert.equal(serialized.includes(secret), false, "store must not contain plaintext recovery or password data");
    }
    assert.equal(stored.users.find(item => item.username === "member.recovery").recoveryCodeHash.length, 64);
  } finally {
    if (isolated.server.listening) await new Promise(resolve => isolated.server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("marks session cookies Secure behind a trusted HTTPS proxy", async () => {
  const previousTrustProxy = process.env.ABSHDY_TRUST_PROXY;
  const previousCookie = cookie;
  process.env.ABSHDY_TRUST_PROXY = "true";
  const origin = "https://" + new URL(baseUrl).host;
  const proxyHeaders = { Origin: origin, "X-Forwarded-Proto": "https" };
  try {
    const login = await jsonRequest("/api/auth/login", "POST", {
      password: ownerPassword
    }, false, proxyHeaders);
    assert.equal(login.status, 200);
    const issuedCookie = login.headers.get("set-cookie");
    assert.match(issuedCookie, /; Path=\//);
    assert.match(issuedCookie, /; HttpOnly(?:;|$)/);
    assert.match(issuedCookie, /; SameSite=Strict(?:;|$)/);
    assert.match(issuedCookie, /; Max-Age=28800(?:;|$)/);
    assert.match(issuedCookie, /; Secure(?:;|$)/);
    assert.doesNotMatch(issuedCookie, /; Domain=/i);

    const sessionCookie = issuedCookie.split(";")[0];
    const logout = await jsonRequest("/api/auth/logout", "POST", {}, false, {
      ...proxyHeaders, Cookie: sessionCookie
    });
    assert.equal(logout.status, 200);
    const clearedCookie = logout.headers.get("set-cookie");
    assert.match(clearedCookie, /; Path=\//);
    assert.match(clearedCookie, /; HttpOnly(?:;|$)/);
    assert.match(clearedCookie, /; SameSite=Strict(?:;|$)/);
    assert.match(clearedCookie, /; Max-Age=0(?:;|$)/);
    assert.match(clearedCookie, /; Secure(?:;|$)/);
    const invalidated = await request("/api/auth/me", {
      headers: { ...proxyHeaders, Cookie: sessionCookie }
    }, false);
    assert.equal((await invalidated.json()).authenticated, false);
  } finally {
    if (previousTrustProxy === undefined) delete process.env.ABSHDY_TRUST_PROXY;
    else process.env.ABSHDY_TRUST_PROXY = previousTrustProxy;
    cookie = previousCookie;
  }
});

test("allows same-origin writes and rejects null, cross-host, and cross-protocol origins", async () => {
  const allowed = await jsonRequest("/api/conversations", "POST", { title: "Same origin" }, true, {
    Origin: baseUrl
  });
  assert.equal(allowed.status, 201);
  const nullOrigin = await jsonRequest("/api/conversations", "POST", { title: "Null origin" }, true, {
    Origin: "null"
  });
  assert.equal(nullOrigin.status, 403);
  const hostMismatch = await jsonRequest("/api/conversations", "POST", { title: "Wrong host" }, true, {
    Origin: "http://attacker.example"
  });
  assert.equal(hostMismatch.status, 403);
  const protocolMismatch = await jsonRequest("/api/conversations", "POST", { title: "Wrong protocol" }, true, {
    Origin: "https://" + new URL(baseUrl).host
  });
  assert.equal(protocolMismatch.status, 403);
});

test("keeps owner settings behind an authenticated session", async () => {
  const response = await request("/api/admin/settings", {}, false);
  assert.equal(response.status, 401);
});

test("stores loopback read-only database profiles with encrypted credentials", async () => {
  const anonymous = await request("/api/admin/database-profiles", {}, false);
  assert.equal(anonymous.status, 401);
  const base = {
    name: "Local reports", engine: "postgresql", database: "reports", port: 5432,
    username: "report_reader", password: "test-only-profile-password", accessMode: "read-only"
  };
  const remoteHost = await jsonRequest("/api/admin/database-profiles", "POST", { ...base, host: "db.example.com" });
  assert.equal(remoteHost.status, 400);
  const writeRole = await jsonRequest("/api/admin/database-profiles", "POST", { ...base, accessMode: "read-write" });
  assert.equal(writeRole.status, 400);

  const created = await jsonRequest("/api/admin/database-profiles", "POST", base);
  assert.equal(created.status, 201);
  const { profile } = await created.json();
  assert.equal(profile.host, "127.0.0.1");
  assert.equal(profile.accessMode, "read-only");
  assert.equal(profile.hasCredential, true);
  assert.equal(Object.hasOwn(profile, "credential"), false);
  assert.equal(Object.hasOwn(profile, "password"), false);

  const storedText = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(storedText.includes(base.password), false);
  const stored = JSON.parse(storedText);
  const persisted = stored.databaseProfiles.find(item => item.id === profile.id);
  assert.ok(persisted.credential.data);
  assert.notEqual(persisted.credential.data, base.password);

  const listed = await jsonRequest("/api/admin/database-profiles", "GET");
  assert.equal((await listed.json()).profiles.length, 1);
  const removed = await jsonRequest("/api/admin/database-profiles/" + profile.id, "DELETE", {});
  assert.equal(removed.status, 200);
  assert.equal((await (await jsonRequest("/api/admin/database-profiles", "GET")).json()).profiles.length, 0);
});

test("requires a reason and explicit approval for a stored database request without executing it", async () => {
  const base = {
    name: "Approval-test profile", engine: "postgresql", database: "reports", port: 5432,
    username: "report_reader", password: "test-only-run-profile-password", accessMode: "read-only"
  };
  const profileResponse = await jsonRequest("/api/admin/database-profiles", "POST", base);
  assert.equal(profileResponse.status, 201);
  const profileId = (await profileResponse.json()).profile.id;
  const sql = "SELECT id FROM orders WHERE status = 'open'";

  const anonymous = await request("/api/admin/database-runs", {}, false);
  assert.equal(anonymous.status, 401);
  const writeSql = await jsonRequest("/api/admin/database-runs", "POST", {
    profileId, sql: "DELETE FROM orders", reason: "cleanup"
  });
  assert.equal(writeSql.status, 400);
  const noReason = await jsonRequest("/api/admin/database-runs", "POST", { profileId, sql });
  assert.equal(noReason.status, 400);

  const created = await jsonRequest("/api/admin/database-runs", "POST", { profileId, sql, reason: "Review a report query" });
  assert.equal(created.status, 201);
  const createdData = await created.json();
  const pending = createdData.run;
  assert.equal(pending.status, "awaiting_approval");
  assert.equal(pending.query, sql);
  assert.equal(pending.requestReason, "Review a report query");
  assert.equal(createdData.executed, false);

  const wrongPhrase = await jsonRequest(`/api/admin/database-runs/${pending.id}/approve`, "POST", {
    approval: "approve", queryDigest: pending.queryDigest, reason: "Reviewed locally"
  });
  assert.equal(wrongPhrase.status, 400);
  const changedQuery = await jsonRequest(`/api/admin/database-runs/${pending.id}/approve`, "POST", {
    approval: "APPROVE LOCAL READ-ONLY QUERY", queryDigest: "0".repeat(64), reason: "Reviewed locally"
  });
  assert.equal(changedQuery.status, 409);
  const approvedResponse = await jsonRequest(`/api/admin/database-runs/${pending.id}/approve`, "POST", {
    approval: "APPROVE LOCAL READ-ONLY QUERY", queryDigest: pending.queryDigest, reason: "Need a plan for a report"
  });
  assert.equal(approvedResponse.status, 200);
  const approved = await approvedResponse.json();
  assert.equal(approved.executed, false);
  assert.equal(approved.run.status, "approved_not_run");
  assert.equal(approved.run.approvalReason, "Need a plan for a report");
  assert.equal((await jsonRequest(`/api/admin/database-runs/${pending.id}/approve`, "POST", {
    approval: "APPROVE LOCAL READ-ONLY QUERY", queryDigest: pending.queryDigest, reason: "Again"
  })).status, 409);

  const secondRequest = await jsonRequest("/api/admin/database-runs", "POST", {
    profileId, sql: "SELECT id FROM orders", reason: "Check a second report"
  });
  const cancellable = (await secondRequest.json()).run;
  const cancelledResponse = await jsonRequest(`/api/admin/database-runs/${cancellable.id}/cancel`, "POST", {});
  assert.equal(cancelledResponse.status, 200);
  const cancelled = await cancelledResponse.json();
  assert.equal(cancelled.executed, false);
  assert.equal(cancelled.run.status, "cancelled");
  assert.equal((await jsonRequest(`/api/admin/database-runs/${cancellable.id}/approve`, "POST", {
    approval: "APPROVE LOCAL READ-ONLY QUERY", queryDigest: cancellable.queryDigest, reason: "Too late"
  })).status, 409);

  const storedText = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(storedText.includes(sql), false);
  const stored = JSON.parse(storedText);
  assert.ok(stored.databaseRuns.every(run => run.payload.data && !Object.hasOwn(run, "query")));
  const auditText = JSON.stringify(stored.auditEvents.filter(event => event.targetType === "database-run"));
  assert.equal(auditText.includes(sql), false);
  const history = await (await jsonRequest("/api/admin/database-runs", "GET")).json();
  assert.equal(history.runs.length, 2);
  assert.ok(history.runs.some(run => run.status === "cancelled"));
  assert.ok(history.runs.some(run => run.status === "approved_not_run"));
});

test("renames and deletes only the selected conversation", async () => {
  const created = await jsonRequest("/api/conversations", "POST", { title: "Temporary" });
  const id = (await created.json()).conversation.id;
  const renamed = await jsonRequest("/api/conversations/" + id, "PATCH", { title: "Renamed task" });
  assert.equal(renamed.status, 200);
  assert.equal((await renamed.json()).conversation.title, "Renamed task");
  const invalid = await jsonRequest("/api/conversations/" + id, "PATCH", { title: " " });
  assert.equal(invalid.status, 400);
  const deleted = await request("/api/conversations/" + id, { method: "DELETE" });
  assert.equal(deleted.status, 200);
  const missing = await request("/api/conversations/" + id);
  assert.equal(missing.status, 404);
});

test("persists conversations and does not store uploaded image bytes", async () => {
  const created = await jsonRequest("/api/conversations", "POST", { title: "Vision test" });
  assert.equal(created.status, 201);
  const data = await created.json();
  conversationId = data.conversation.id;
  const sent = await jsonRequest("/api/conversations/" + conversationId + "/messages", "POST", {
    mode: "vision", model: "not-installed",
    content: "Read the visible text.",
    image: {
      mimeType: "image/png", name: "sample.png",
      data: Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.from("test-image")]).toString("base64")
    }
  });
  assert.equal(sent.status, 502);
  const read = await request("/api/conversations/" + conversationId);
  const conversation = (await read.json()).conversation;
  assert.equal(conversation.messages.length, 1);
  assert.deepEqual(conversation.messages[0].attachment, { mimeType: "image/png", name: "sample.png" });
  assert.equal("data" in conversation.messages[0], false);
  const invalidImage = await jsonRequest("/api/conversations/" + conversationId + "/messages", "POST", {
    mode: "vision", model: "not-installed", content: "try invalid image",
    image: { mimeType: "image/gif", name: "bad.gif", data: "aGVsbG8=" }
  });
  assert.equal(invalidImage.status, 415);
  const unchanged = await request("/api/conversations/" + conversationId);
  assert.equal((await unchanged.json()).conversation.messages.length, 1);
  const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(disk.includes(Buffer.from("test-image").toString("base64")), false);
});

test("forwards vision images to local Ollama in regular and streamed chat without saving image bytes", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  const requests = [];
  const mock = createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      requests.push({ path: req.url, body });
      if (body.stream) {
        res.writeHead(200, { "Content-Type": "application/x-ndjson" });
        res.end(JSON.stringify({ message: { content: "Local vision fixture reply." }, done: true }) + "\n");
      } else {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: { content: "Local vision fixture reply." } }));
      }
    });
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  try {
    if (!cookie) {
      const setup = await jsonRequest("/api/auth/setup", "POST", {
        name: "Vision fixture owner", password: ownerPassword
      }, false);
      assert.equal(setup.status, 201);
    }
    const created = await jsonRequest("/api/conversations", "POST", { title: "Local vision fixture" });
    assert.equal(created.status, 201);
    const id = (await created.json()).conversation.id;
    const imageBytes = Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"), Buffer.from("private-vision-fixture")
    ]);
    const imageData = imageBytes.toString("base64");
    const payload = {
      content: "Describe the visible object.", mode: "vision", model: "local-vision-fixture",
      image: { mimeType: "image/png", name: "fixture.png", data: imageData }
    };

    const regular = await jsonRequest("/api/conversations/" + id + "/messages", "POST", payload);
    assert.equal(regular.status, 200);
    assert.equal((await regular.json()).message.content, "Local vision fixture reply.");

    const streamed = await jsonRequest("/api/conversations/" + id + "/messages/stream", "POST", {
      ...payload, clientMessageId: "33333333-3333-4333-8333-333333333333"
    });
    assert.equal(streamed.status, 200);
    const frames = (await streamed.text()).split("\n\n").filter(frame => frame.startsWith("data: "));
    const events = frames.map(frame => JSON.parse(frame.slice(6)));
    assert.equal(events.at(-1).type, "done");
    assert.equal(events.at(-1).message.content, "Local vision fixture reply.");

    assert.equal(requests.length, 2);
    for (const [index, received] of requests.entries()) {
      assert.equal(received.path, "/api/chat");
      assert.equal(received.body.model, "local-vision-fixture");
      assert.equal(received.body.stream, index === 1);
      assert.match(received.body.messages[0].content, /inspect the supplied image/i);
      assert.match(received.body.messages[0].content, /Do not infer hidden details/i);
      const userMessage = received.body.messages.at(-1);
      assert.equal(userMessage.role, "user");
      assert.equal(userMessage.content, "Describe the visible object.");
      assert.deepEqual(userMessage.images, [imageData]);
    }

    const saved = (await (await request("/api/conversations/" + id)).json()).conversation;
    const imageMessages = saved.messages.filter(message => message.attachment?.name === "fixture.png");
    assert.equal(imageMessages.length, 2);
    assert.ok(imageMessages.every(message => !Object.hasOwn(message, "data") && !Object.hasOwn(message, "images")));
    const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
    assert.equal(disk.includes(imageData), false);
  } finally {
    if (previousUrl === undefined) delete process.env.OLLAMA_URL;
    else process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("enforces local-only inference and rejects remote Ollama endpoints", async () => {
  if (!cookie) {
    const setup = await jsonRequest("/api/auth/setup", "POST", {
      name: "Local-only policy owner", password: ownerPassword
    }, false);
    assert.equal(setup.status, 201);
  }
  const denied = await jsonRequest("/api/admin/settings", "POST", {
    paidEnabled: true, providerUrl: "https://provider.example", model: "example", apiKey: "test-secret",
    approval: "APPROVE PAID SERVICES"
  });
  assert.equal(denied.status, 400);
  assert.match((await denied.json()).error, /local-only/);
  const settings = await (await request("/api/admin/settings")).json();
  assert.equal(settings.paidEnabled, false);
  assert.equal(settings.paidConfigured, false);
  const diskBefore = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(diskBefore.includes("test-secret"), false);

  const previousUrl = process.env.OLLAMA_URL;
  const nativeFetch = globalThis.fetch;
  const attemptedExternalCalls = [];
  process.env.OLLAMA_URL = "https://provider.example";
  globalThis.fetch = async (input, options = {}) => {
    const rawUrl = typeof input === "string" ? input : input?.url;
    const url = new URL(rawUrl, baseUrl);
    if (url.origin === baseUrl) return nativeFetch(input, options);
    attemptedExternalCalls.push(url.href);
    return new Response(JSON.stringify({ message: { content: "unexpected external reply" } }), {
      status: 200, headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const status = await (await request("/api/status", {}, false)).json();
    assert.equal(status.modelProvider, "local Ollama");
    assert.equal(status.online, false);
    assert.match(status.modelError, /loopback/);

    const created = await jsonRequest("/api/conversations", "POST", { title: "Local-only vision" });
    const id = (await created.json()).conversation.id;
    const imageData = Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"), Buffer.from("private-local-only-fixture")
    ]).toString("base64");
    const payload = {
      content: "Describe this private image.", mode: "vision", model: "local-model",
      image: { mimeType: "image/png", name: "private.png", data: imageData }
    };
    const regular = await jsonRequest("/api/conversations/" + id + "/messages", "POST", payload);
    assert.equal(regular.status, 502);
    assert.match((await regular.json()).error, /loopback/);

    const streamed = await jsonRequest("/api/conversations/" + id + "/messages/stream", "POST", {
      ...payload, clientMessageId: "55555555-5555-4555-8555-555555555555"
    });
    assert.equal(streamed.status, 200);
    const events = (await streamed.text()).split("\n\n")
      .filter(frame => frame.startsWith("data: "))
      .map(frame => JSON.parse(frame.slice(6)));
    assert.equal(events.at(-1).type, "error");
    assert.match(events.at(-1).error, /loopback/);
    assert.deepEqual(attemptedExternalCalls, []);
    const saved = (await (await request("/api/conversations/" + id)).json()).conversation;
    assert.equal(saved.messages.filter(message => message.attachment?.name === "private.png").length, 2);
    assert.ok(saved.messages.every(message => !Object.hasOwn(message, "images") && !Object.hasOwn(message, "data")));
    const diskAfter = await readFile(path.join(dataDir, "store.json"), "utf8");
    assert.equal(diskAfter.includes(imageData), false);
    assert.equal(diskAfter.includes("test-secret"), false);
    const persistedStore = JSON.parse(diskAfter);
    const auditJson = JSON.stringify(persistedStore.auditEvents);
    assert.equal(auditJson.includes("Describe this private image."), false);
    assert.equal(auditJson.includes(imageData), false);
  } finally {
    globalThis.fetch = nativeFetch;
    if (previousUrl === undefined) delete process.env.OLLAMA_URL;
    else process.env.OLLAMA_URL = previousUrl;
  }

  const appearance = await jsonRequest("/api/admin/settings", "POST", {
    appName: "Abshdy Test", accent: "#336699"
  });
  assert.equal(appearance.status, 200);
  assert.equal((await appearance.json()).accent, "#336699");
});

test("startup migration removes saved external provider credentials", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-local-only-migration-"));
  const legacy = {
    version: 1, users: [], conversations: [], projects: [], libraryFiles: [], rules: [], auditEvents: [],
    settings: {
      appName: "Legacy local app", accent: "#72d9d1", paidEnabled: true,
      paidConfig: { iv: "legacy", tag: "credential", data: "must-be-removed" }
    }
  };
  let legacyApp;
  try {
    await writeFile(path.join(root, "store.json"), JSON.stringify(legacy));
    legacyApp = await startServer({ dataDir: root, host: "127.0.0.1", port: 0 });
    const response = await fetch("http://127.0.0.1:" + legacyApp.address.port + "/api/status");
    const status = await response.json();
    assert.equal(status.modelProvider, "local Ollama");
    assert.equal(status.settings.paidEnabled, false);
    assert.equal(status.settings.paidConfigured, false);
    const migrated = JSON.parse(await readFile(path.join(root, "store.json"), "utf8"));
    assert.equal(migrated.settings.paidEnabled, false);
    assert.equal(migrated.settings.paidConfig, null);
    assert.equal(JSON.stringify(migrated).includes("must-be-removed"), false);
  } finally {
    if (legacyApp?.server?.listening) await new Promise(resolve => legacyApp.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});

test("caps simultaneous request-body reads and closes excess uploads", async () => {
  const stalledRequests = [];
  for (let index = 0; index < 2; index += 1) {
    let controller;
    const body = new ReadableStream({
      start(stream) {
        controller = stream;
        stream.enqueue(new TextEncoder().encode("{"));
      }
    });
    const promise = fetch(baseUrl + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" }, body, duplex: "half"
    });
    stalledRequests.push({ controller, promise });
  }
  try {
    await new Promise(resolve => setTimeout(resolve, 60));
    const excess = await jsonRequest("/api/auth/setup", "POST", { name: "Excess body", password: ownerPassword }, false);
    assert.equal(excess.status, 429);
    assert.equal(excess.headers.get("connection"), "close");
    assert.match((await excess.json()).error, /too many request bodies/i);
  } finally {
    for (const pending of stalledRequests) pending.controller.close();
    const completed = await Promise.all(stalledRequests.map(item => item.promise));
    assert.ok(completed.every(response => response.status === 400));
  }
});

test("closes a request whose body does not finish before the receive timeout", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-body-timeout-"));
  let timeoutApp;
  try {
    timeoutApp = await startServer({ dataDir: root, host: "127.0.0.1", port: 0, bodyReadTimeoutMs: 40 });
    const body = new ReadableStream({ start(stream) { stream.enqueue(new TextEncoder().encode("{")); } });
    await assert.rejects(fetch("http://127.0.0.1:" + timeoutApp.address.port + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" }, body, duplex: "half"
    }), /fetch failed/i);
    const status = await fetch("http://127.0.0.1:" + timeoutApp.address.port + "/api/status");
    assert.equal(status.status, 200);
  } finally {
    if (timeoutApp?.server?.listening) await new Promise(resolve => timeoutApp.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});

test("keeps code execution disabled unless its dependencies and approval exist", async () => {
  const denied = await jsonRequest("/api/admin/settings", "POST", {
    sandboxEnabled: true, approval: ""
  });
  assert.equal(denied.status, 400);
  const execute = await jsonRequest("/api/execute", "POST", {
    language: "javascript", source: "console.log('x')"
  });
  assert.equal(execute.status, 503);
});

test("enrolls a device once and encrypts queued job payload and result", async () => {
  const unauthorized = await jsonRequest("/api/devices/next", "POST", {}, false);
  assert.equal(unauthorized.status, 401);
  const inviteResponse = await jsonRequest("/api/admin/device-invites", "POST", {});
  assert.equal(inviteResponse.status, 201);
  const invite = (await inviteResponse.json()).inviteToken;
  const enrollResponse = await jsonRequest("/api/devices/enroll", "POST", {
    invite, name: "Test Worker", capabilities: ["ollama-chat"]
  }, false);
  assert.equal(enrollResponse.status, 201);
  const enrolled = await enrollResponse.json();
  deviceId = enrolled.deviceId;
  deviceToken = enrolled.deviceToken;
  const deviceHeaders = { Authorization: "Bearer " + deviceToken };
  const heartbeat = await jsonRequest("/api/devices/heartbeat", "POST", {
    capabilities: ["ollama-chat", "ollama-chat", "", "x".repeat(90)],
    routingProfile: {
      available: true,
      models: [
        { name: "qwen3:4b", sizeBytes: 4000000000 },
        { name: "qwen3:4b", sizeBytes: 9000000000 },
        { name: "bad model", sizeBytes: 1 },
        { name: "llama3:8b", sizeBytes: -1 }
      ],
      memoryBudgetBytes: 6000000000,
      ignored: "must-not-persist"
    }
  }, false, deviceHeaders);
  assert.equal(heartbeat.status, 200);
  const heartbeatStore = JSON.parse(await readFile(path.join(dataDir, "store.json"), "utf8"));
  const heartbeatDevice = heartbeatStore.devices.find(item => item.id === deviceId);
  assert.deepEqual(heartbeatDevice.capabilities, ["ollama-chat", "ollama-chat", "", "x".repeat(40)]);
  assert.deepEqual(heartbeatDevice.routingProfile, {
    available: true,
    models: [
      { name: "qwen3:4b", sizeBytes: 4000000000 },
      { name: "llama3:8b", sizeBytes: null }
    ],
    memoryBudgetBytes: 6000000000
  });
  assert.equal(heartbeatDevice.routingProfile.ignored, undefined);
  const queuedResponse = await jsonRequest("/api/admin/jobs", "POST", {
    deviceId, model: "local-test", mode: "code", prompt: "Explain a safe SQL migration."
  });
  assert.equal(queuedResponse.status, 201);
  const jobId = (await queuedResponse.json()).job.id;
  const claimResponses = await Promise.all([
    jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders),
    jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders)
  ]);
  const claims = await Promise.all(claimResponses.map(response => response.json()));
  const delivered = claims.filter(item => item.job?.id === jobId);
  const empty = claims.filter(item => item.job === null);
  assert.equal(delivered.length, 1, "a queued job must be delivered to only one concurrent poll");
  assert.equal(empty.length, 1, "the competing poll must observe the job as already claimed");
  const claimed = delivered[0];
  assert.equal(claimed.job.payload.prompt, "Explain a safe SQL migration.");
  assert.equal(typeof claimed.lease.id, "string");
  assert.ok(claimed.lease.id.length > 20);
  assert.ok(claimed.lease.expiresAt > Date.now());
  const missingLease = await jsonRequest(
    "/api/devices/jobs/" + jobId + "/result", "POST", { output: "stale result" }, false, deviceHeaders
  );
  assert.equal(missingLease.status, 409);
  const resultResponse = await jsonRequest(
    "/api/devices/jobs/" + jobId + "/result", "POST",
    { leaseId: claimed.lease.id, output: "Use a transaction and backup." }, false, deviceHeaders
  );
  assert.equal(resultResponse.status, 200);
  const detail = await request("/api/admin/jobs/" + jobId);
  const job = (await detail.json()).job;
  assert.equal(job.status, "completed");
  assert.equal(job.result.output, "Use a transaction and backup.");
  const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(disk.includes("Explain a safe SQL migration."), false);
  assert.equal(disk.includes("Use a transaction and backup."), false);
  assert.equal(disk.includes(deviceToken), false);
  const oldDeviceToken = deviceToken;
  const rotatedResponse = await jsonRequest("/api/admin/devices/" + deviceId + "/rotate-token", "POST", {});
  assert.equal(rotatedResponse.status, 200);
  const rotated = await rotatedResponse.json();
  assert.equal(rotated.deviceId, deviceId);
  assert.ok(rotated.deviceToken);
  assert.notEqual(rotated.deviceToken, oldDeviceToken);
  const oldCredential = await jsonRequest("/api/devices/heartbeat", "POST", {}, false, {
    Authorization: "Bearer " + oldDeviceToken
  });
  assert.equal(oldCredential.status, 401);
  const newCredential = await jsonRequest("/api/devices/heartbeat", "POST", {}, false, {
    Authorization: "Bearer " + rotated.deviceToken
  });
  assert.equal(newCredential.status, 200);
  const rotatedStore = JSON.parse(await readFile(path.join(dataDir, "store.json"), "utf8"));
  const rotatedDevice = rotatedStore.devices.find(item => item.id === deviceId);
  assert.equal(rotatedDevice.tokenHash, createHash("sha256").update(rotated.deviceToken).digest("hex"));
  assert.equal(JSON.stringify(rotatedStore).includes(rotated.deviceToken), false);
  deviceToken = rotated.deviceToken;
  const replay = await jsonRequest("/api/devices/enroll", "POST", { invite }, false);
  assert.equal(replay.status, 401);
});

test("reclaims an expired HTTP lease and rejects the previous worker result", async () => {
  await new Promise(resolve => app.server.close(resolve));
  app = await startServer({ dataDir, host: "127.0.0.1", port: 0, workerLeaseMs: 500 });
  baseUrl = "http://127.0.0.1:" + app.address.port;
  const ownerLogin = await jsonRequest("/api/auth/login", "POST", { password: ownerPassword }, false);
  assert.equal(ownerLogin.status, 200);
  const deviceHeaders = { Authorization: "Bearer " + deviceToken };
  const queued = await jsonRequest("/api/admin/jobs", "POST", {
    deviceId, model: "local-test", mode: "code", prompt: "lease expiry regression"
  });
  assert.equal(queued.status, 201);
  const jobId = (await queued.json()).job.id;
  const firstResponse = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(firstResponse.status, 200);
  const first = await firstResponse.json();
  assert.equal(first.job.id, jobId);
  assert.ok(first.lease.expiresAt > Date.now());
  await new Promise(resolve => setTimeout(resolve, 550));
  const secondResponse = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(secondResponse.status, 200);
  const second = await secondResponse.json();
  assert.equal(second.job.id, jobId);
  assert.notEqual(second.lease.id, first.lease.id);
  const stale = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: first.lease.id, output: "must be rejected"
  }, false, deviceHeaders);
  assert.equal(stale.status, 409);
  const current = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: second.lease.id, output: "current lease accepted"
  }, false, deviceHeaders);
  assert.equal(current.status, 200);
  const detail = await request("/api/admin/jobs/" + jobId);
  assert.equal((await detail.json()).job.status, "completed");
});

test("refuses a second server process for the same data directory", async () => {
  await assert.rejects(
    startServer({ dataDir, host: "127.0.0.1", port: 0 }),
    error => error.code === "ABSHDY_DATA_DIRECTORY_LOCKED"
  );
  assert.equal(app.server.listening, true);
});
test("saved conversations survive a server restart", async () => {
  await new Promise(resolve => app.server.close(resolve));
  app = await startServer({ dataDir, host: "127.0.0.1", port: 0 });
  baseUrl = "http://127.0.0.1:" + app.address.port;
  cookie = "";
  const anonymous = await request("/api/conversations", {}, false);
  assert.equal(anonymous.status, 401);
  const login = await jsonRequest("/api/auth/login", "POST", { password: ownerPassword }, false);
  assert.equal(login.status, 200);
  const listed = await request("/api/conversations");
  const entries = (await listed.json()).conversations;
  assert.ok(entries.some(item => item.id === conversationId));
});

test("streams Ollama chunks and replays a completed client message without duplicating it", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let upstreamRequests = 0;
  const mock = createServer((req, res) => {
    req.resume();
    upstreamRequests += 1;
    res.writeHead(200, { "Content-Type": "application/x-ndjson" });
    res.write(JSON.stringify({ message: { content: "Stream " }, done: false }) + "\n");
    setTimeout(() => res.end(JSON.stringify({ message: { content: "works." }, done: true }) + "\n"), 15);
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  const id = "11111111-1111-4111-8111-111111111111";
  try {
    const created = await jsonRequest("/api/conversations", "POST", { title: "Stream test" });
    const conversation = (await created.json()).conversation;
    const pathname = "/api/conversations/" + conversation.id + "/messages/stream";
    const body = { content: "Please stream", mode: "chat", model: "test-model", clientMessageId: id };
    const response = await jsonRequest(pathname, "POST", body);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/event-stream/);
    const frames = (await response.text()).split("\n\n").filter(frame => frame.startsWith("data: "));
    const events = frames.map(frame => JSON.parse(frame.slice(6)));
    assert.deepEqual(events.filter(event => event.type === "delta").map(event => event.text), ["Stream ", "works."]);
    assert.equal(events.at(-1).type, "done");
    const saved = await (await request("/api/conversations/" + conversation.id)).json();
    assert.equal(saved.conversation.messages.filter(message => message.role === "user").length, 1);
    assert.equal(saved.conversation.messages.at(-1).content, "Stream works.");
    assert.equal(saved.conversation.messages.at(-1).replyTo, id);

    const replay = await jsonRequest(pathname, "POST", body);
    assert.equal(replay.status, 200);
    assert.match(await replay.text(), /Stream works\./);
    assert.equal(upstreamRequests, 1);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("cancels upstream generation and retries into the same conversation turn", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let upstreamRequests = 0;
  let upstreamClosedResolve;
  const upstreamClosed = new Promise(resolve => { upstreamClosedResolve = resolve; });
  const mock = createServer((req, res) => {
    req.resume();
    upstreamRequests += 1;
    res.writeHead(200, { "Content-Type": "application/x-ndjson" });
    if (upstreamRequests > 1) {
      res.end(JSON.stringify({ message: { content: "recovered" }, done: true }) + "\n");
      return;
    }
    res.write(JSON.stringify({ message: { content: "partial" }, done: false }) + "\n");
    const timer = setInterval(() => {
      if (!res.destroyed) res.write(JSON.stringify({ message: { content: " more" }, done: false }) + "\n");
    }, 100);
    res.on("close", () => {
      clearInterval(timer);
      upstreamClosedResolve(true);
    });
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  const id = "22222222-2222-4222-8222-222222222222";
  try {
    const created = await jsonRequest("/api/conversations", "POST", { title: "Cancel test" });
    const conversation = (await created.json()).conversation;
    const pathname = "/api/conversations/" + conversation.id + "/messages/stream";
    const body = { content: "Cancel then retry", mode: "chat", model: "test-model", clientMessageId: id };
    const controller = new AbortController();
    const response = await request(pathname, {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let received = "";
    while (!received.includes('"type":"delta"')) {
      const chunk = await reader.read();
      assert.equal(chunk.done, false);
      received += decoder.decode(chunk.value, { stream: true });
    }
    assert.match(received, /partial/);
    controller.abort();
    const stopped = await Promise.race([
      upstreamClosed,
      new Promise(resolve => setTimeout(() => resolve(false), 1500))
    ]);
    assert.equal(stopped, true, "client cancellation should stop the upstream request");

    let saved;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      saved = await (await request("/api/conversations/" + conversation.id)).json();
      if (saved.conversation.messages.some(message => message.interrupted)) break;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    assert.equal(saved.conversation.messages.filter(message => message.role === "user").length, 1);
    assert.equal(saved.conversation.messages.at(-1).content, "partial");
    assert.equal(saved.conversation.messages.at(-1).interrupted, true);

    const retried = await jsonRequest(pathname, "POST", body);
    assert.equal(retried.status, 200);
    assert.match(await retried.text(), /recovered/);
    saved = await (await request("/api/conversations/" + conversation.id)).json();
    assert.equal(saved.conversation.messages.filter(message => message.role === "user").length, 1);
    assert.equal(saved.conversation.messages.filter(message => message.role === "assistant").length, 1);
    assert.equal(saved.conversation.messages.at(-1).content, "recovered");
    assert.equal(saved.conversation.messages.at(-1).interrupted, undefined);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("shares saved conversations across owner sessions while keeping guests out", async () => {
  const secondLogin = await fetch(baseUrl + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: ownerPassword })
  });
  assert.equal(secondLogin.status, 200);
  const secondCookie = secondLogin.headers.get("set-cookie").split(";")[0];

  const secondSessionList = await fetch(baseUrl + "/api/conversations", {
    headers: { Cookie: secondCookie }
  });
  const secondSessionItems = (await secondSessionList.json()).conversations;
  assert.ok(secondSessionItems.some(item => item.id === conversationId));

  const createdFromSecondSession = await fetch(baseUrl + "/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: secondCookie },
    body: JSON.stringify({ title: "Second device" })
  });
  const newConversationId = (await createdFromSecondSession.json()).conversation.id;
  const firstSessionList = await request("/api/conversations");
  const firstSessionItems = (await firstSessionList.json()).conversations;
  assert.ok(firstSessionItems.some(item => item.id === newConversationId));

  const guestList = await fetch(baseUrl + "/api/conversations");
  assert.equal(guestList.status, 401);
});


test("syncs a new turn from a second owner session into the same conversation", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let upstreamBody;
  const mock = createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      upstreamBody = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: { content: "Shared turn from the second session." } }));
    });
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  try {
    await jsonRequest("/api/admin/settings", "POST", { paidEnabled: false });
    const secondLogin = await fetch(baseUrl + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ownerPassword })
    });
    assert.equal(secondLogin.status, 200);
    const secondCookie = secondLogin.headers.get("set-cookie").split(";")[0];
    const created = await fetch(baseUrl + "/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: secondCookie },
      body: JSON.stringify({ title: "Cross-session sync" })
    });
    assert.equal(created.status, 201);
    const id = (await created.json()).conversation.id;

    const turn = await fetch(baseUrl + "/api/conversations/" + id + "/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: secondCookie },
      body: JSON.stringify({ content: "Message from second session.", mode: "chat", model: "mock-sync-model" })
    });
    assert.equal(turn.status, 200);
    assert.equal((await turn.json()).message.content, "Shared turn from the second session.");
    assert.ok(upstreamBody.messages.some(message => message.content === "Message from second session."));

    const firstSessionView = await request("/api/conversations/" + id);
    assert.equal(firstSessionView.status, 200);
    const messages = (await firstSessionView.json()).conversation.messages;
    assert.deepEqual(messages.map(message => [message.role, message.content]), [
      ["user", "Message from second session."],
      ["assistant", "Shared turn from the second session."]
    ]);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("scopes projects, rules, and library files while retrieving related project chats", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  process.env.OLLAMA_URL = "http://127.0.0.1:1";
  let upstreamBody;
  const mock = createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      upstreamBody = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      res.writeHead(200, { "Content-Type": "application/x-ndjson" });
      res.end(JSON.stringify({ message: { content: "I found the saved project detail." }, done: true }) + "\n");
    });
  });
  let mockStarted = false;
  try {
    const atlasResponse = await jsonRequest("/api/projects", "POST", { name: "Atlas" });
    assert.equal(atlasResponse.status, 201);
    const atlas = (await atlasResponse.json()).project;
    const otherResponse = await jsonRequest("/api/projects", "POST", { name: "Borealis" });
    const other = (await otherResponse.json()).project;

    const globalRule = await jsonRequest("/api/library/rules", "POST", {
      content: "Keep saved answers concise.", projectId: null
    });
    assert.equal(globalRule.status, 201);
    const projectRule = await jsonRequest("/api/library/rules", "POST", {
      content: "Atlas uses Falcon as the release codename.", projectId: atlas.id
    });
    assert.equal(projectRule.status, 201);
    await jsonRequest("/api/library/rules", "POST", {
      content: "Borealis is confidential and uses the Lynx codename.", projectId: other.id
    });

    const fileText = "Atlas release notes: Falcon is planned for June 12.";
    const uploaded = await jsonRequest("/api/library/files", "POST", {
      name: "docs/atlas-notes.md", mimeType: "text/markdown",
      data: Buffer.from(fileText).toString("base64"), projectId: atlas.id
    });
    assert.equal(uploaded.status, 201);
    const file = (await uploaded.json()).file;
    assert.equal(file.name, "atlas-notes.md");
    assert.equal(file.projectId, atlas.id);
    const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
    assert.equal(disk.includes(fileText), false);

    const older = await jsonRequest("/api/conversations", "POST", {
      title: "Atlas discussion", projectId: atlas.id
    });
    const olderId = (await older.json()).conversation.id;
    const atlasList = await request("/api/conversations?projectId=" + atlas.id);
    assert.ok((await atlasList.json()).conversations.some(item => item.id === olderId));
    const otherProjectList = await request("/api/conversations?projectId=" + other.id);
    assert.equal((await otherProjectList.json()).conversations.some(item => item.id === olderId), false);
    const oldTurn = await jsonRequest("/api/conversations/" + olderId + "/messages", "POST", {
      content: "The Falcon release date is June 12.", mode: "chat", model: "missing-model"
    });
    assert.equal(oldTurn.status, 502);

    await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
    mockStarted = true;
    process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
    const current = await jsonRequest("/api/conversations", "POST", {
      title: "Current Atlas chat", projectId: atlas.id
    });
    const currentId = (await current.json()).conversation.id;
    const stream = await jsonRequest("/api/conversations/" + currentId + "/messages/stream", "POST", {
      content: "Write a read-only query to inspect Atlas's release date.",
      mode: "dba", model: "mock", clientMessageId: "33333333-3333-4333-8333-333333333333"
    });
    assert.equal(stream.status, 200);
    assert.match(await stream.text(), /I found the saved project detail/);
    const systemContext = upstreamBody.messages[0].content;
    assert.match(systemContext, /Assume there is no live database connection/);
    assert.match(systemContext, /Prefer read-only catalog queries and SELECT examples/);
    assert.match(systemContext, /Keep saved answers concise/);
    assert.match(systemContext, /Atlas uses Falcon/);
    assert.match(systemContext, /Falcon is planned for June 12/);
    assert.match(systemContext, /The Falcon release date is June 12/);
    assert.doesNotMatch(systemContext, /Borealis is confidential/);
    assert.doesNotMatch(systemContext, /Lynx codename/);

    const search = await request("/api/search?q=Falcon%20release&projectId=" + atlas.id);
    const hits = await search.json();
    assert.ok(hits.files.some(item => item.id === file.id));
    assert.ok(hits.conversations.some(item => item.conversationId === olderId));
    assert.ok(hits.rules.some(item => item.projectId === atlas.id));

    const library = await request("/api/library?projectId=" + atlas.id);
    const visible = await library.json();
    assert.ok(visible.files.some(item => item.id === file.id));
    assert.ok(visible.rules.some(item => item.projectId === null));
    assert.ok(visible.rules.some(item => item.projectId === atlas.id));
    assert.equal(visible.rules.some(item => item.projectId === other.id), false);
    const download = await request("/api/library/files/" + file.id);
    assert.equal(download.status, 200);
    assert.equal(await download.text(), fileText);
    const anonymous = await request("/api/library", {}, false);
    assert.equal(anonymous.status, 401);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    if (mockStarted) await new Promise(resolve => mock.close(resolve));
  }
});

test("runs local OCR safely and removes its temporary image", async () => {
  const mockDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-test-"));
  const ocrDataDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-data-"));
  const receiptPath = path.join(mockDir, "received-input.txt");
  const mockCommand = path.join(mockDir, "mock-tesseract.mjs");
  const mockApp = await startServer({
    dataDir: ocrDataDir, host: "127.0.0.1", port: 0,
    tesseractCommand: process.execPath,
    tesseractArgs: [mockCommand, receiptPath]
  });
  const mockUrl = "http://127.0.0.1:" + mockApp.address.port;
  try {
    await writeFile(mockCommand, [
      'import { readFile, writeFile } from "node:fs/promises";',
      'const input = process.argv[3];',
      'const bytes = await readFile(input);',
      'await writeFile(process.argv[2], input);',
      'if (process.argv[4] !== "-" || process.argv[5] !== "-l" || process.argv[6] !== "ara+eng") process.exit(3);',
      'if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") process.exit(2);',
      'process.stdout.write("recognized Arabic and English text");'
    ].join("\n"), { mode: 0o600 });
    const setup = await fetch(mockUrl + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "OCR owner", password: ownerPassword })
    });
    assert.equal(setup.status, 201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/kL8AAAAASUVORK5CYII=";
    const unauthorized = await fetch(mockUrl + "/api/ocr", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mimeType: "image/png", data: png })
    });
    assert.equal(unauthorized.status, 401);
    const wrongType = await fetch(mockUrl + "/api/ocr", {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mimeType: "image/png", data: Buffer.from("not a png").toString("base64") })
    });
    assert.equal(wrongType.status, 400);
    const result = await fetch(mockUrl + "/api/ocr", {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mimeType: "image/png", data: png })
    });
    assert.equal(result.status, 200);
    assert.equal((await result.json()).text, "recognized Arabic and English text");
    const temporaryInput = await readFile(receiptPath, "utf8");
    await assert.rejects(access(temporaryInput));
    const savedStore = await readFile(path.join(ocrDataDir, "store.json"), "utf8");
    assert.equal(savedStore.includes(png), false);
  } finally {
    if (mockApp.server.listening) await new Promise(resolve => mockApp.server.close(resolve));
    const fs = await import("node:fs/promises");
    await Promise.all([
      fs.rm(mockDir, { recursive: true, force: true }),
      fs.rm(ocrDataDir, { recursive: true, force: true })
    ]);
  }
});

test("cleans temporary OCR images after Tesseract failures, timeouts, and output overflow", async () => {
  const mockDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-failure-test-"));
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-failure-data-"));
  const receiptPath = path.join(mockDir, "received-input.txt");
  const modePath = path.join(mockDir, "mode.txt");
  const mockCommand = path.join(mockDir, "mock-tesseract.mjs");
  const mockApp = await startServer({
    dataDir, host: "127.0.0.1", port: 0, ocrTimeoutMs: 1500,
    tesseractCommand: process.execPath, tesseractArgs: [mockCommand, modePath, receiptPath]
  });
  const mockUrl = "http://127.0.0.1:" + mockApp.address.port;
  try {
    await writeFile(mockCommand, [
      'import { readFile, writeFile } from "node:fs/promises";',
      'const [modePath, receiptPath, input] = process.argv.slice(2, 5);',
      'const mode = await readFile(modePath, "utf8");',
      'await writeFile(receiptPath, input);',
      'if (mode === "overflow") { process.stdout.write("x".repeat(70_000)); }',
      'else if (mode === "timeout") { setInterval(() => {}, 1000); }',
      'else if (mode === "language") { process.stderr.write("Failed loading language \'ara\'\\n"); process.exitCode = 1; }',
      'else if (mode === "failure") { process.stderr.write("private mock diagnostic\\n"); process.exitCode = 7; }',
      'else { process.stdout.write("ok"); }'
    ].join("\n"), { mode: 0o600 });
    const setup = await fetch(mockUrl + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "OCR failure owner", password: ownerPassword })
    });
    assert.equal(setup.status, 201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/kL8AAAAASUVORK5CYII=";
    const recognize = async mode => {
      await writeFile(modePath, mode);
      const response = await fetch(mockUrl + "/api/ocr", {
        method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ mimeType: "image/png", data: png })
      });
      const body = await response.json();
      const temporaryInput = await readFile(receiptPath, "utf8");
      await assert.rejects(access(temporaryInput));
      return { response, body };
    };

    const failed = await recognize("failure");
    assert.equal(failed.response.status, 422);
    assert.match(failed.body.error, /OCR could not read this image/i);
    assert.doesNotMatch(failed.body.error, /private mock diagnostic/i);

    const missingLanguage = await recognize("language");
    assert.equal(missingLanguage.response.status, 422);
    assert.match(missingLanguage.body.error, /Install the requested Tesseract language data/i);

    const overflow = await recognize("overflow");
    assert.equal(overflow.response.status, 413);
    assert.match(overflow.body.error, /output exceeded the safe limit/i);

    const timeout = await recognize("timeout");
    assert.equal(timeout.response.status, 504);
    assert.match(timeout.body.error, /OCR took too long/i);
  } finally {
    if (mockApp.server.listening) await new Promise(resolve => mockApp.server.close(resolve));
    const fs = await import("node:fs/promises");
    await Promise.all([
      fs.rm(mockDir, { recursive: true, force: true }),
      fs.rm(dataDir, { recursive: true, force: true })
    ]);
  }
});

test("reports a missing Tesseract executable and removes its temporary input", async () => {
  const mockDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-missing-test-"));
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-missing-data-"));
  const appWithMissingEngine = await startServer({
    dataDir, host: "127.0.0.1", port: 0,
    tesseractCommand: path.join(mockDir, "tesseract-not-installed.exe")
  });
  const before = new Set((await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-")));
  try {
    const base = "http://127.0.0.1:" + appWithMissingEngine.address.port;
    const setup = await fetch(base + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "OCR missing owner", password: ownerPassword })
    });
    assert.equal(setup.status, 201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const response = await fetch(base + "/api/ocr", {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mimeType: "image/png", data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/kL8AAAAASUVORK5CYII=" })
    });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /needs Tesseract and the Arabic\/English language data installed/i);
    const after = (await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-"));
    assert.deepEqual(after.filter(name => !before.has(name)), []);
  } finally {
    if (appWithMissingEngine.server.listening) await new Promise(resolve => appWithMissingEngine.server.close(resolve));
    const fs = await import("node:fs/promises");
    await Promise.all([
      fs.rm(mockDir, { recursive: true, force: true }),
      fs.rm(dataDir, { recursive: true, force: true })
    ]);
  }
});

test("edits and removes only the owner's library rules and files", async () => {
  const projectResponse = await jsonRequest("/api/projects", "POST", { name: "Library controls" });
  const project = (await projectResponse.json()).project;
  const ruleResponse = await jsonRequest("/api/library/rules", "POST", {
    content: "Use the first project title.", projectId: null
  });
  const rule = (await ruleResponse.json()).rule;
  const updatedResponse = await jsonRequest("/api/library/rules/" + rule.id, "PATCH", {
    content: "Use the project title from its settings.", projectId: project.id
  });
  assert.equal(updatedResponse.status, 200);
  const updated = (await updatedResponse.json()).rule;
  assert.equal(updated.content, "Use the project title from its settings.");
  assert.equal(updated.projectId, project.id);

  const fileResponse = await jsonRequest("/api/library/files", "POST", {
    name: "remove-me.md", mimeType: "text/markdown",
    data: Buffer.from("temporary library entry").toString("base64"), projectId: project.id
  });
  const file = (await fileResponse.json()).file;
  const diskPath = path.join(dataDir, "library", file.id + ".bin");
  assert.equal((await access(diskPath).then(() => true)), true);
  const forbidden = await request("/api/library/files/" + file.id, { method: "DELETE" }, false);
  assert.equal(forbidden.status, 401);
  const deletedFile = await request("/api/library/files/" + file.id, { method: "DELETE" });
  assert.equal(deletedFile.status, 200);
  await assert.rejects(access(diskPath));
  const missingFile = await request("/api/library/files/" + file.id);
  assert.equal(missingFile.status, 404);

  const deletedRule = await request("/api/library/rules/" + rule.id, { method: "DELETE" });
  assert.equal(deletedRule.status, 200);
  const library = await request("/api/library?projectId=" + project.id);
  assert.equal((await library.json()).rules.some(item => item.id === rule.id), false);
});

test("retains an image only when saved to the library and verifies local deletion", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-image-retention-"));
  const dataPath = path.join(root, "data");
  const isolated = await startServer({ dataDir: dataPath, host: "127.0.0.1", port: 0 });
  const base = "http://127.0.0.1:" + isolated.address.port;
  let cookie = "";
  const sendJson = (pathname, method, body) => fetch(base + pathname, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  try {
    const setup = await sendJson("/api/auth/setup", "POST", { name: "Image retention owner", password: ownerPassword });
    assert.equal(setup.status, 201);
    cookie = setup.headers.get("set-cookie").split(";")[0];
    const imageBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/kL8AAAAASUVORK5CYII=", "base64");
    const upload = await sendJson("/api/library/files", "POST", {
      name: "kept-image.png", mimeType: "image/png", data: imageBytes.toString("base64")
    });
    assert.equal(upload.status, 201);
    const { file } = await upload.json();
    const diskPath = path.join(dataPath, "library", file.id + ".bin");
    assert.deepEqual(await readFile(diskPath), imageBytes);
    const persisted = await readFile(path.join(dataPath, "store.json"), "utf8");
    assert.equal(persisted.includes(imageBytes.toString("base64")), false);
    assert.ok(JSON.parse(persisted).libraryFiles.some(item => item.id === file.id));

    const download = await sendJson("/api/library/files/" + file.id, "GET");
    assert.equal(download.status, 200);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), imageBytes);

    const deletion = await sendJson("/api/library/files/" + file.id, "DELETE");
    assert.equal(deletion.status, 200);
    await assert.rejects(access(diskPath));
    const remainingFiles = await readdir(path.join(dataPath, "library"));
    assert.equal(remainingFiles.includes(file.id + ".bin"), false);
    const afterDelete = JSON.parse(await readFile(path.join(dataPath, "store.json"), "utf8"));
    assert.equal(afterDelete.libraryFiles.some(item => item.id === file.id), false);
    const missing = await sendJson("/api/library/files/" + file.id, "GET");
    assert.equal(missing.status, 404);
  } finally {
    if (isolated.server.listening) await new Promise(resolve => isolated.server.close(resolve));
    const fs = await import("node:fs/promises");
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("owner audit history is scoped, paginated, exportable, and excludes submitted secrets", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-audit-test-"));
  const isolated = await startServer({ dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0 });
  const url = "http://127.0.0.1:" + isolated.address.port;
  const sendJson = (pathname, method, body, session) => fetch(url + pathname, {
    method,
    headers: { "Content-Type": "application/json", ...(session ? { Cookie: session } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  try {
    const setup = await sendJson("/api/auth/setup", "POST", { name: "Audit Owner", password: ownerPassword });
    assert.equal(setup.status, 201);
    const ownerCookie = setup.headers.get("set-cookie").split(";")[0];
    const unauthenticated = await sendJson("/api/admin/audit", "GET");
    assert.equal(unauthenticated.status, 401);

    const projectResponse = await sendJson("/api/projects", "POST", { name: "Audit Scope" }, ownerCookie);
    const project = (await projectResponse.json()).project;
    const ruleResponse = await sendJson("/api/library/rules", "POST", {
      content: "RULE_BODY_SECRET", projectId: project.id
    }, ownerCookie);
    const rule = (await ruleResponse.json()).rule;
    const updateRule = await sendJson("/api/library/rules/" + rule.id, "PATCH", {
      content: "UPDATED_RULE_BODY_SECRET", projectId: project.id
    }, ownerCookie);
    assert.equal(updateRule.status, 200);
    assert.equal((await sendJson("/api/library/rules/" + rule.id, "DELETE", undefined, ownerCookie)).status, 200);

    const fileResponse = await sendJson("/api/library/files", "POST", {
      name: "PRIVATE_FILENAME_SECRET.txt", mimeType: "text/plain",
      data: Buffer.from("FILE_CONTENT_SECRET").toString("base64"), projectId: project.id
    }, ownerCookie);
    const file = (await fileResponse.json()).file;
    assert.equal((await sendJson("/api/library/files/" + file.id, "DELETE", undefined, ownerCookie)).status, 200);

    const memberResponse = await sendJson("/api/admin/users", "POST", {
      name: "Audit Member", username: "audit-member", password: "audit-member-password"
    }, ownerCookie);
    assert.equal(memberResponse.status, 201);
    const memberData = await memberResponse.json();
    const memberLogin = await sendJson("/api/auth/login", "POST", {
      username: "audit-member", password: "audit-member-password"
    });
    const memberCookie = memberLogin.headers.get("set-cookie").split(";")[0];
    assert.equal((await sendJson("/api/admin/audit", "GET", undefined, memberCookie)).status, 403);
    assert.equal((await sendJson("/api/admin/audit/export", "GET", undefined, memberCookie)).status, 403);

    const rotatedCode = await sendJson(
      "/api/admin/users/" + memberData.user.id + "/recovery-code", "POST", {}, ownerCookie
    );
    const rotatedRecovery = (await rotatedCode.json()).recoveryCode;
    assert.equal((await sendJson("/api/admin/users/" + memberData.user.id, "PATCH", { enabled: false }, ownerCookie)).status, 200);
    assert.equal((await sendJson("/api/admin/settings", "POST", { appName: "Audit app", accent: "#123456" }, ownerCookie)).status, 200);

    const firstPage = await sendJson("/api/admin/audit?limit=2", "GET", undefined, ownerCookie);
    const first = await firstPage.json();
    assert.equal(firstPage.status, 200);
    assert.equal(first.events.length, 2);
    assert.equal(first.total, 9);
    assert.equal(first.nextOffset, 2);
    const secondPage = await sendJson("/api/admin/audit?limit=2&offset=2", "GET", undefined, ownerCookie);
    const second = await secondPage.json();
    assert.equal(secondPage.status, 200);
    assert.equal(second.events.length, 2);
    assert.equal(second.events.some(event => first.events.some(previous => previous.id === event.id)), false);
    assert.equal((await sendJson("/api/admin/audit?limit=101", "GET", undefined, ownerCookie)).status, 400);
    assert.equal((await sendJson("/api/admin/audit?offset=-1", "GET", undefined, ownerCookie)).status, 400);

    const exported = await sendJson("/api/admin/audit/export", "GET", undefined, ownerCookie);
    assert.equal(exported.status, 200);
    assert.match(exported.headers.get("content-disposition"), /abshdy-audit\.json/);
    assert.match(exported.headers.get("content-type"), /application\/json/);
    assert.equal(exported.headers.get("cache-control"), "no-store");
    const archive = await exported.json();
    assert.equal(archive.events.length, 9);
    const serialized = JSON.stringify(archive);
    for (const secret of [
      "RULE_BODY_SECRET", "UPDATED_RULE_BODY_SECRET", "FILE_CONTENT_SECRET",
      "PRIVATE_FILENAME_SECRET.txt", memberData.recoveryCode, rotatedRecovery,
      "audit-member-password"
    ]) assert.equal(serialized.includes(secret), false);
    const actions = new Set(archive.events.map(event => event.action));
    for (const action of [
      "library.rule.create", "library.rule.update", "library.rule.delete",
      "library.file.upload", "library.file.delete", "admin.member.create",
      "admin.member.recovery-code", "admin.member.disable", "admin.settings.update"
    ]) assert.ok(actions.has(action), "missing audit action: " + action);
    assert.deepEqual(archive.events.find(event => event.action === "admin.settings.update").fields, ["appearance"]);
  } finally {
    if (isolated.server.listening) await new Promise(resolve => isolated.server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("limits repeated password failures from one address", async () => {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetch(baseUrl + "/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ownerPassword + "-wrong" })
    });
    assert.equal(response.status, 401);
  }
  const blocked = await fetch(baseUrl + "/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: ownerPassword })
  });
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
});

test("expires sessions server-side and resets the address throttle after its window", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-session-expiry-"));
  const startTime = Date.now();
  let now = startTime;
  const isolated = await startServer({
    dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0,
    loginFailureLimit: 2, loginWindowMs: 120_000, now: () => now
  });
  const url = "http://127.0.0.1:" + isolated.address.port;
  const sendJson = (pathname, body, headers = {}) => fetch(url + pathname, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body)
  });
  try {
    const setup = await sendJson("/api/auth/setup", {
      name: "Expiry Owner", password: ownerPassword
    });
    assert.equal(setup.status, 201);
    const sessionCookie = setup.headers.get("set-cookie").split(";")[0];
    assert.match(setup.headers.get("set-cookie"), /Max-Age=28800/);
    const me = () => fetch(url + "/api/auth/me", { headers: { Cookie: sessionCookie } });
    assert.equal((await (await me()).json()).authenticated, true);

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const wrong = await sendJson("/api/auth/login", { password: "wrong-password" });
      assert.equal(wrong.status, 401);
    }
    const blocked = await sendJson("/api/auth/login", { password: ownerPassword });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get("retry-after"), "120");

    now += 120_000;
    const recoveredLogin = await sendJson("/api/auth/login", { password: ownerPassword });
    assert.equal(recoveredLogin.status, 200);
    now = startTime + 120_000 + (8 * 60 * 60 * 1000) + 1;
    assert.equal((await (await me()).json()).authenticated, false);
    now = startTime + 1;
    assert.equal((await (await me()).json()).authenticated, false);
  } finally {
    if (isolated.server.listening) await new Promise(resolve => isolated.server.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("builds a valid UTF-8 ZIP and omits secret and runtime paths", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-package-test-"));
  try {
    await Promise.all([
      writeFile(path.join(root, "README.md"), "Abshdy archive test"),
      writeFile(path.join(root, ".env"), "API_KEY=should-not-ship"),
      writeFile(path.join(root, ".env.example"), "API_KEY=replace-me"),
      fsMkdir(path.join(root, "data")),
      fsMkdir(path.join(root, "models")),
      fsMkdir(path.join(root, "node_modules", "sample")),
      fsMkdir(path.join(root, "backups"))
    ]);
    await Promise.all([
      writeFile(path.join(root, "data", "store.json"), "{\"private\":true}"),
      writeFile(path.join(root, "models", "weights.gguf"), Buffer.from([0x00, 0x01, 0x02])),
      writeFile(path.join(root, "models", "model-metadata.json"), "{\"localOnly\":true}"),
      writeFile(path.join(root, "node_modules", "sample", "index.js"), "not included"),
      writeFile(path.join(root, "backups", "Abshdy_V1_prototype.zip"), Buffer.from([0x50, 0x4b, 0x03, 0x04]))
    ]);
    const files = await collectPackageFiles(root);
    const names = files.map(file => file.name);
    assert.deepEqual(names, [".env.example", "README.md", "backups/Abshdy_V1_prototype.zip"]);
    assert.equal(findPotentialSecret("API_KEY: " + "A".repeat(32)), true);
    assert.equal(findPotentialSecret('API_KEY: "https://provider.example/v1"'), false);
    assert.equal(findPotentialSecret('API_KEY: "LongSecretTestInMiddleOnly1234567890"'), true);

    const contents = [
      { name: "README.md", data: Buffer.from("Abshdy archive test") },
      { name: "ملف.txt", data: Buffer.from("نص عربي") }
    ];
    const zip = createZipArchive(contents);
    assert.deepEqual(listZipEntryNames(zip), contents.map(entry => entry.name));
    const extractedEntries = readZipEntries(zip);
    assert.equal(extractedEntries.get("ملف.txt").toString("utf8"), "نص عربي");
    const nameLength = zip.readUInt16LE(26);
    const dataOffset = 30 + nameLength + zip.readUInt16LE(28);
    const compressedSize = zip.readUInt32LE(18);
    const compressed = zip.subarray(dataOffset, dataOffset + compressedSize);
    const { inflateRawSync } = await import("node:zlib");
    const extracted = inflateRawSync(compressed);
    assert.equal(extracted.toString("utf8"), "Abshdy archive test");
    assert.equal(zip.readUInt32LE(14), crc32(extracted));
    const corrupted = Buffer.from(zip);
    corrupted[dataOffset] ^= 0xff;
    assert.throws(() => readZipEntries(corrupted));
  } finally {
    const fs = await import("node:fs/promises");
    await fs.rm(root, { recursive: true, force: true });
  }
});

test("Git ignores local credentials, model weights, databases, and generated APKs", () => {
  const ignoredPaths = [
    ".env", "data/store.json", "credentials.json", "owner.secret", "models/local.gguf",
    "models/local.safetensors", "output.sqlite", "logs/server.log", "android/local.properties",
    "android/app/build/outputs/apk/debug/app.apk"
  ];
  const result = spawnSync("git", ["check-ignore", "--no-index", "-v", ...ignoredPaths], {
    cwd: repositoryRoot, encoding: "utf8", windowsHide: true
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || "Expected every local-only path to match a Git ignore rule.");
  assert.equal(result.stdout.trim().split(/\r?\n/).length, ignoredPaths.length);
});

test("marks model context limits and continues recent history in a new project chat", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let requests = 0;
  let continuationPayload;
  const mock = createServer((req, res) => {
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      requests += 1;
      const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (requests === 1) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ message: { content: "The deployment guide says Q-42." } }));
        return;
      }
      if (requests === 2) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "input length exceeds the maximum context length" }));
        return;
      }
      continuationPayload = payload;
      res.writeHead(200, { "Content-Type": "application/x-ndjson" });
      res.end(JSON.stringify({ message: { content: "Continuing from Q-42." }, done: true }) + "\n");
    });
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  try {
    const projectResponse = await jsonRequest("/api/projects", "POST", { name: "Context continuation" });
    const project = (await projectResponse.json()).project;
    const created = await jsonRequest("/api/conversations", "POST", {
      title: "Deployment notes", projectId: project.id
    });
    const sourceId = (await created.json()).conversation.id;
    const firstTurn = await jsonRequest("/api/conversations/" + sourceId + "/messages", "POST", {
      content: "Our deployment code is Q-42.", mode: "chat", model: "mock"
    });
    assert.equal(firstTurn.status, 200);
    assert.equal((await firstTurn.json()).message.content, "The deployment guide says Q-42.");

    const limited = await jsonRequest("/api/conversations/" + sourceId + "/messages/stream", "POST", {
      content: "Continue with the next step.", mode: "chat", model: "mock",
      clientMessageId: "44444444-4444-4444-8444-444444444444"
    });
    assert.equal(limited.status, 200);
    const events = (await limited.text()).split("\n\n")
      .filter(frame => frame.startsWith("data: "))
      .map(frame => JSON.parse(frame.slice(6)));
    assert.equal(events.find(event => event.type === "error")?.contextLimit, true);

    const continuedResponse = await jsonRequest("/api/conversations/" + sourceId + "/continue", "POST", {
      title: "Deployment notes — continuation"
    });
    assert.equal(continuedResponse.status, 201);
    const continued = (await continuedResponse.json()).conversation;
    assert.notEqual(continued.id, sourceId);
    assert.equal(continued.projectId, project.id);
    assert.equal(continued.continuedFrom.conversationId, sourceId);
    assert.deepEqual(continued.messages.map(message => [message.role, message.content]), [
      ["user", "Our deployment code is Q-42."],
      ["assistant", "The deployment guide says Q-42."],
      ["user", "Continue with the next step."]
    ]);

    const nextTurn = await jsonRequest("/api/conversations/" + continued.id + "/messages/stream", "POST", {
      content: "Now explain how Q-42 should be rolled back.", mode: "chat", model: "mock",
      clientMessageId: "55555555-5555-4555-8555-555555555555"
    });
    assert.equal(nextTurn.status, 200);
    assert.match(await nextTurn.text(), /Continuing from Q-42/);
    assert.ok(continuationPayload.messages.some(message => message.content === "Our deployment code is Q-42."));
    assert.ok(continuationPayload.messages.some(message => message.content === "The deployment guide says Q-42."));
    assert.ok(continuationPayload.messages.some(message => message.content === "Continue with the next step."));

    const sourceAfter = (await (await request("/api/conversations/" + sourceId)).json()).conversation;
    assert.equal(sourceAfter.messages.length, 3);
    assert.equal(sourceAfter.continuedFrom, undefined);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("restores backup entries in a temporary folder and rejects traversal paths", async () => {
  const backup = createZipArchive([
    { name: "README.md", data: Buffer.from("preserved source") },
    { name: "src/main.py", data: Buffer.from("print('restored')\n") }
  ]);
  const restored = await verifyBackupArchive(backup);
  assert.deepEqual(restored, { archiveEntries: 2, restoredFiles: 2, restoredBytes: 34 });

  const unsafe = createZipArchive([{ name: "../outside.txt", data: Buffer.from("blocked") }]);
  await assert.rejects(verifyBackupArchive(unsafe), /unsafe archive path/i);
});

async function fsMkdir(directory) {
  const fs = await import("node:fs/promises");
  return fs.mkdir(directory, { recursive: true });
}

test("enforces the exact 20 MiB image boundary before OCR, model requests or persistence", async () => {
  const fs = await import("node:fs/promises");
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-image-boundary-"));
  const receipt = path.join(root, "ocr-input.txt");
  const command = path.join(root, "mock-ocr.mjs");
  const dataPath = path.join(root, "data");
  const limit = 20 * 1024 * 1024;
  const pngHeader = Buffer.from("89504e470d0a1a0a", "hex");
  // Synthetic signature fixtures: these test size gates, not image decoding.
  const imageAt = size => {
    const bytes = Buffer.alloc(size, 0x61);
    pngHeader.copy(bytes);
    return { mimeType: "image/png", name: "boundary.png", data: bytes.toString("base64") };
  };
  const atLimit = imageAt(limit), aboveLimit = imageAt(limit + 1);
  const priorUrl = process.env.OLLAMA_URL;
  let boundaryApp;
  const seen = [];
  const mock = createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      const image = body.messages.flatMap(message => message.images || []).at(-1);
      seen.push(image ? Buffer.from(image, "base64").length : null);
      const reply = { message: { content: "boundary accepted" }, done: true };
      res.writeHead(200, { "Content-Type": body.stream ? "application/x-ndjson" : "application/json" });
      res.end(JSON.stringify(reply) + "\n");
    } catch {
      res.writeHead(500).end();
    }
  });
  try {
    await writeFile(command, [
      'import { stat, appendFile } from "node:fs/promises";',
      'const size = (await stat(process.argv[3])).size;',
      'await appendFile(process.argv[2], String(size) + "\\n");',
      'process.stdout.write("OCR boundary accepted");'
    ].join("\n"));
    await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
    process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
    boundaryApp = await startServer({ dataDir: dataPath, host: "127.0.0.1", port: 0,
      tesseractCommand: process.execPath, tesseractArgs: [command, receipt],
    imageToMeshRunner: async bytes => ({
      mesh: Buffer.from("# mesh\nv 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 2 3\nf 1 4 2\nf 2 4 3\nf 3 4 1\n"),
      compute: "cpu"
    }) });
    const base = "http://127.0.0.1:" + boundaryApp.address.port;
    let session = "";
    const post = (url, body) => fetch(base + url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(session ? { Cookie: session } : {}) },
      body: JSON.stringify(body)
    });
    const setup = await post("/api/auth/setup", { name: "Boundary test owner", password: ownerPassword });
    assert.equal(setup.status, 201);
    session = setup.headers.get("set-cookie").split(";")[0];
    const created = await post("/api/conversations", { title: "Image boundary" });
    assert.equal(created.status, 201);
    const id = (await created.json()).conversation.id;
    const route = "/api/conversations/" + id + "/messages";
    const input = image => ({ content: "Image size test", mode: "vision", model: "test-model", image });
    const store = () => readFile(path.join(dataPath, "store.json"), "utf8");
    const baseline = await store();

    for (const endpoint of [route, route + "/stream"]) {
      const denied = await post(endpoint, input(aboveLimit));
      assert.equal(denied.status, 413, endpoint);
      await denied.text();
    }
    const meshLimit = 20 * 1024 * 1024;
    const meshDenied = await post("/api/mesh/reconstruct", imageAt(meshLimit + 1));
    assert.equal(meshDenied.status, 413, "/api/mesh/reconstruct");
    assert.match((await meshDenied.json()).error, /20 MB or smaller/i);
    const ocrDenied = await post("/api/ocr", aboveLimit);
    assert.equal(ocrDenied.status, 413);
    await ocrDenied.text();
    assert.deepEqual(seen, []);
    await assert.rejects(access(receipt));
    assert.equal(await store(), baseline, "rejected images must not change persisted data");

    const invalidImages = [
      { image: { mimeType: "image/png", data: "%%%" }, status: 400 },
      { image: { mimeType: "image/png", data: Buffer.from("not a png").toString("base64") }, status: 400 },
      { image: { mimeType: "image/gif", data: Buffer.from("GIF89a").toString("base64") }, status: 415 }
    ];
    for (const invalid of invalidImages) {
      for (const endpoint of [route, route + "/stream"]) {
        const rejected = await post(endpoint, input(invalid.image));
        assert.equal(rejected.status, invalid.status, endpoint);
        await rejected.json();
      }
      const rejectedOcr = await post("/api/ocr", invalid.image);
      assert.equal(rejectedOcr.status, invalid.status, "/api/ocr");
      await rejectedOcr.json();
      const rejectedMesh = await post("/api/mesh/reconstruct", invalid.image);
      assert.equal(rejectedMesh.status, invalid.status, "/api/mesh/reconstruct");
      await rejectedMesh.json();
    }
    assert.deepEqual(seen, [], "invalid images must not reach the model");
    await assert.rejects(access(receipt), "invalid images must not reach OCR");
    assert.equal(await store(), baseline, "invalid images must not change persisted data");

    const accepted = await post(route, input(atLimit));
    assert.equal(accepted.status, 200);
    assert.equal((await accepted.json()).message.content, "boundary accepted");
    const streamed = await post(route + "/stream", input(atLimit));
    assert.equal(streamed.status, 200);
    const frames = (await streamed.text()).split("\n\n").filter(frame => frame.startsWith("data: "));
    assert.equal(JSON.parse(frames.at(-1).slice(6)).type, "done");
    assert.deepEqual(seen, [limit, limit]);

    const ocrAccepted = await post("/api/ocr", atLimit);
    assert.equal(ocrAccepted.status, 200);
    assert.equal((await ocrAccepted.json()).text, "OCR boundary accepted");
    const meshAccepted = await post("/api/mesh/reconstruct", imageAt(20 * 1024 * 1024));
    assert.equal(meshAccepted.status, 200);
    assert.match(await meshAccepted.text(), /^# mesh/m);
    assert.equal(await readFile(receipt, "utf8"), String(limit) + "\n");
    const saved = await store();
    assert.equal(saved.includes(atLimit.data), false);
    assert.equal(saved.includes(aboveLimit.data), false);
  } finally {
    if (priorUrl === undefined) delete process.env.OLLAMA_URL;
    else process.env.OLLAMA_URL = priorUrl;
    if (boundaryApp?.server.listening) await new Promise(resolve => boundaryApp.server.close(resolve));
    if (mock.listening) await new Promise(resolve => mock.close(resolve));
    await fs.rm(root, { recursive: true, force: true });
  }
});


test("serializes concurrent conversation writes into one valid store snapshot", async () => {
  const marker = "parallel-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  const results = await Promise.all(Array.from({ length: 12 }, (_, index) =>
    jsonRequest("/api/conversations", "POST", { title: marker + "-" + index })
  ));
  assert.ok(results.every(result => result.status === 201));
  const created = await Promise.all(results.map(result => result.json()));
  assert.equal(new Set(created.map(item => item.conversation.id)).size, 12);

  const snapshot = JSON.parse(await readFile(path.join(dataDir, "store.json"), "utf8"));
  assert.equal(snapshot.conversations.filter(item => item.title.startsWith(marker)).length, 12);
  await assert.rejects(access(path.join(dataDir, "store.json.tmp")), { code: "ENOENT" });
});

test("recovers a complete interrupted store snapshot when the main file is missing", async () => {
  const fs = await import("node:fs/promises");
  const recoveryDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-store-recovery-"));
  const snapshot = await readFile(path.join(dataDir, "store.json"));
  const encryptionKey = await readFile(path.join(dataDir, ".encryption-key"));
  await writeFile(path.join(recoveryDir, ".encryption-key"), encryptionKey);
  await writeFile(path.join(recoveryDir, "store.json.tmp"), snapshot);

  const recoveryApp = await startServer({ dataDir: recoveryDir, host: "127.0.0.1", port: 0 });
  const recoveryUrl = "http://127.0.0.1:" + recoveryApp.address.port;
  try {
    const login = await fetch(recoveryUrl + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: ownerPassword })
    });
    assert.equal(login.status, 200);
    const session = login.headers.get("set-cookie").split(";")[0];
    const listing = await fetch(recoveryUrl + "/api/conversations", { headers: { Cookie: session } });
    assert.equal(listing.status, 200);
    const rows = (await listing.json()).conversations;
    assert.ok(rows.some(item => item.id === conversationId));
    assert.deepEqual(await readFile(path.join(recoveryDir, "store.json")), snapshot);
    await assert.rejects(access(path.join(recoveryDir, "store.json.tmp")), { code: "ENOENT" });
  } finally {
    if (recoveryApp.server.listening) await new Promise(resolve => recoveryApp.server.close(resolve));
    await fs.rm(recoveryDir, { recursive: true, force: true });
  }
});


test("archives and restores conversations without deleting their messages", async () => {
  const created = await jsonRequest("/api/conversations", "POST", { title: "Archive regression" });
  assert.equal(created.status, 201);
  const id = (await created.json()).conversation.id;
  const activeUrl = "/api/conversations?projectId=all";
  assert.ok((await (await request(activeUrl)).json()).conversations.some(item => item.id === id));

  const invalid = await jsonRequest("/api/conversations/" + id, "PATCH", { archived: "true" });
  assert.equal(invalid.status, 400);
  assert.ok((await (await request(activeUrl)).json()).conversations.some(item => item.id === id));

  const archived = await jsonRequest("/api/conversations/" + id, "PATCH", { archived: true });
  assert.equal(archived.status, 200);
  assert.ok((await archived.json()).conversation.archivedAt);
  assert.ok(!(await (await request(activeUrl)).json()).conversations.some(item => item.id === id));
  const archiveList = await request(activeUrl + "&archived=true");
  const archivedRow = (await archiveList.json()).conversations.find(item => item.id === id);
  assert.ok(archivedRow);
  assert.equal(archivedRow.messageCount, 0);

  const restored = await jsonRequest("/api/conversations/" + id, "PATCH", { archived: false });
  assert.equal(restored.status, 200);
  assert.equal((await restored.json()).conversation.archivedAt, null);
  assert.ok((await (await request(activeUrl)).json()).conversations.some(item => item.id === id));
});

test("permanently deletes only the selected conversation from persisted storage", async () => {
  const selectedResponse = await jsonRequest("/api/conversations", "POST", { title: "Delete this chat" });
  const siblingResponse = await jsonRequest("/api/conversations", "POST", { title: "Keep this chat" });
  assert.equal(selectedResponse.status, 201);
  assert.equal(siblingResponse.status, 201);
  const selectedId = (await selectedResponse.json()).conversation.id;
  const siblingId = (await siblingResponse.json()).conversation.id;

  const removed = await request("/api/conversations/" + selectedId, { method: "DELETE" });
  assert.equal(removed.status, 200);
  const repeated = await request("/api/conversations/" + selectedId, { method: "DELETE" });
  assert.equal(repeated.status, 404);

  const listing = (await (await request("/api/conversations?projectId=all")).json()).conversations;
  assert.ok(!listing.some(item => item.id === selectedId));
  assert.ok(listing.some(item => item.id === siblingId));
  const store = JSON.parse(await readFile(path.join(dataDir, "store.json"), "utf8"));
  assert.ok(!store.conversations.some(item => item.id === selectedId));
  assert.ok(store.conversations.some(item => item.id === siblingId));
});


test("surfaces Ollama stream errors and preserves partial output as interrupted", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let upstreamRequests = 0;
  const mock = createServer((req, res) => {
    req.resume();
    upstreamRequests += 1;
    res.writeHead(200, { "Content-Type": "application/x-ndjson" });
    if (upstreamRequests === 1) {
      res.end(JSON.stringify({ error: "mock Ollama failure" }) + "\n");
      return;
    }
    res.end(
      JSON.stringify({ message: { content: "partial output" }, done: false }) + "\n" +
      JSON.stringify({ error: "mock Ollama stream interrupted" }) + "\n"
    );
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  process.env.OLLAMA_URL = "http://127.0.0.1:" + mock.address().port;
  let clientIdIndex = 0;
  const eventsFrom = async response => (await response.text()).split("\n\n")
    .filter(frame => frame.startsWith("data: "))
    .map(frame => JSON.parse(frame.slice(6)));
  try {
    const createAndSend = async title => {
      const created = await jsonRequest("/api/conversations", "POST", { title });
      const id = (await created.json()).conversation.id;
      const response = await jsonRequest("/api/conversations/" + id + "/messages/stream", "POST", {
        content: "Test upstream error", mode: "chat", model: "mock-model",
        clientMessageId: clientIdIndex++ === 0 ? "33333333-3333-4333-8333-333333333333" : "44444444-4444-4444-8444-444444444444"
      });
      assert.equal(response.status, 200);
      return { id, events: await eventsFrom(response) };
    };

    const emptyFailure = await createAndSend("Ollama empty failure");
    assert.equal(emptyFailure.events.at(-1).type, "error");
    assert.match(emptyFailure.events.at(-1).error, /mock Ollama failure/);
    assert.equal(emptyFailure.events.some(event => event.type === "done"), false);
    const emptySaved = (await (await request("/api/conversations/" + emptyFailure.id)).json()).conversation;
    assert.deepEqual(emptySaved.messages.map(message => message.role), ["user"]);

    const partialFailure = await createAndSend("Ollama partial failure");
    assert.deepEqual(partialFailure.events.filter(event => event.type === "delta").map(event => event.text), ["partial output"]);
    assert.equal(partialFailure.events.at(-1).type, "error");
    assert.match(partialFailure.events.at(-1).error, /mock Ollama stream interrupted/);
    assert.equal(partialFailure.events.some(event => event.type === "done"), false);
    const partialSaved = (await (await request("/api/conversations/" + partialFailure.id)).json()).conversation;
    const assistant = partialSaved.messages.at(-1);
    assert.equal(assistant.role, "assistant");
    assert.equal(assistant.content, "partial output");
    assert.equal(assistant.interrupted, true);
    assert.equal(upstreamRequests, 2);
  } finally {
    process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => mock.close(resolve));
  }
});

test("does not follow redirects returned by the loopback Ollama endpoint", async () => {
  const previousUrl = process.env.OLLAMA_URL;
  let redirectHits = 0;
  const target = createServer((req, res) => {
    redirectHits += 1;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ models: [] }));
  });
  const localModel = createServer((req, res) => {
    res.writeHead(302, { Location: "http://127.0.0.1:" + target.address().port + "/api/tags" });
    res.end();
  });
  try {
    await new Promise(resolve => target.listen(0, "127.0.0.1", resolve));
    await new Promise(resolve => localModel.listen(0, "127.0.0.1", resolve));
    process.env.OLLAMA_URL = "http://127.0.0.1:" + localModel.address().port;
    const status = await (await request("/api/status", {}, false)).json();
    assert.equal(status.online, false);
    assert.equal(status.modelProvider, "local Ollama");
    assert.equal(redirectHits, 0);
    assert.match(status.modelError, /redirect|fetch/i);
  } finally {
    if (previousUrl === undefined) delete process.env.OLLAMA_URL;
    else process.env.OLLAMA_URL = previousUrl;
    await new Promise(resolve => localModel.close(resolve));
    await new Promise(resolve => target.close(resolve));
  }
});

test("owner can revoke an unused enrollment invitation and revoked tokens cannot enroll", async () => {
  const denied = await jsonRequest("/api/admin/device-invites/revoke", "POST", { inviteToken: "x".repeat(43) }, false);
  assert.equal(denied.status, 401);
  const created = await jsonRequest("/api/admin/device-invites", "POST", {});
  assert.equal(created.status, 201);
  const inviteToken = (await created.json()).inviteToken;
  const revoked = await jsonRequest("/api/admin/device-invites/revoke", "POST", { inviteToken });
  assert.equal(revoked.status, 200);
  const repeated = await jsonRequest("/api/admin/device-invites/revoke", "POST", { inviteToken });
  assert.equal(repeated.status, 404);
  const enroll = await jsonRequest("/api/devices/enroll", "POST", { invite: inviteToken, name: "Revoked fixture" }, false);
  assert.equal(enroll.status, 401);
  const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(disk.includes(inviteToken), false);
});

test("parallel enrollment requests can consume a one-time invitation only once", async () => {
  const created = await jsonRequest("/api/admin/device-invites", "POST", {});
  assert.equal(created.status, 201);
  const invite = (await created.json()).inviteToken;
  const attempts = await Promise.all(Array.from({ length: 16 }, () =>
    jsonRequest("/api/devices/enroll", "POST", { invite, name: "Concurrent fixture" }, false)
  ));
  assert.equal(attempts.filter(response => response.status === 201).length, 1);
  assert.equal(attempts.filter(response => response.status === 401).length, 15);
  const replay = await jsonRequest("/api/devices/enroll", "POST", { invite, name: "Replay fixture" }, false);
  assert.equal(replay.status, 401);
  const disk = await readFile(path.join(dataDir, "store.json"), "utf8");
  assert.equal(disk.includes(invite), false);
});


test("device invitation and enrollment state roll back after persistence failures", async () => {
  const fs = await import("node:fs/promises");
  const storePath = path.join(dataDir, "store.json");
  const tempPath = storePath + ".tmp";
  const backupPath = storePath + ".fault-injection-backup";
  const initialStore = JSON.parse(await readFile(storePath, "utf8"));
  const initialDeviceCount = initialStore.devices.length;

  async function withStoreWriteFailure(action) {
    await fs.rename(storePath, backupPath);
    await fs.mkdir(storePath);
    try {
      const response = await action();
      assert.equal(response.status, 500);
    } finally {
      await fs.rm(storePath, { recursive: true, force: true });
      await fs.rm(tempPath, { force: true });
      await fs.rename(backupPath, storePath);
    }
  }

  const enrollmentInviteResponse = await jsonRequest("/api/admin/device-invites", "POST", {});
  assert.equal(enrollmentInviteResponse.status, 201);
  const enrollmentInvite = (await enrollmentInviteResponse.json()).inviteToken;
  await withStoreWriteFailure(() => jsonRequest("/api/devices/enroll", "POST", {
    invite: enrollmentInvite, name: "Persistence rollback fixture"
  }, false));

  const afterFailedEnrollment = JSON.parse(await readFile(storePath, "utf8"));
  assert.ok(afterFailedEnrollment.invites.some(item =>
    item.tokenHash && item.usedAt == null && item.revokedAt == null
  ));
  assert.equal(afterFailedEnrollment.devices.length, initialDeviceCount);
  assert.equal(JSON.stringify(afterFailedEnrollment).includes(enrollmentInvite), false);

  const retriedEnrollment = await jsonRequest("/api/devices/enroll", "POST", {
    invite: enrollmentInvite, name: "Persistence retry fixture"
  }, false);
  assert.equal(retriedEnrollment.status, 201);
  const enrolled = await retriedEnrollment.json();
  const afterRetry = JSON.parse(await readFile(storePath, "utf8"));
  assert.equal(afterRetry.devices.length, initialDeviceCount + 1);
  assert.equal(JSON.stringify(afterRetry).includes(enrollmentInvite), false);
  assert.equal(JSON.stringify(afterRetry).includes(enrolled.deviceToken), false);

  const revokeInviteResponse = await jsonRequest("/api/admin/device-invites", "POST", {});
  assert.equal(revokeInviteResponse.status, 201);
  const revokeInvite = (await revokeInviteResponse.json()).inviteToken;
  await withStoreWriteFailure(() => jsonRequest("/api/admin/device-invites/revoke", "POST", {
    inviteToken: revokeInvite
  }));

  const afterFailedRevocation = JSON.parse(await readFile(storePath, "utf8"));
  assert.ok(afterFailedRevocation.invites.some(item =>
    item.tokenHash && item.revokedAt == null && item.usedAt == null
  ));
  assert.equal(JSON.stringify(afterFailedRevocation).includes(revokeInvite), false);

  const retriedRevocation = await jsonRequest("/api/admin/device-invites/revoke", "POST", {
    inviteToken: revokeInvite
  });
  assert.equal(retriedRevocation.status, 200);
  const rejectedEnrollment = await jsonRequest("/api/devices/enroll", "POST", {
    invite: revokeInvite, name: "Must remain revoked"
  }, false);
  assert.equal(rejectedEnrollment.status, 401);
});


test("worker lease claim and completion roll back after persistence failures", async () => {
  const fs = await import("node:fs/promises");
  const storePath = path.join(dataDir, "store.json");
  const tempPath = storePath + ".tmp";
  const backupPath = storePath + ".lease-rollback-backup";
  const deviceHeaders = { Authorization: "Bearer " + deviceToken };

  async function withStoreWriteFailure(action) {
    await fs.rename(storePath, backupPath);
    await fs.mkdir(storePath);
    try {
      const response = await action();
      assert.equal(response.status, 500);
    } finally {
      await fs.rm(storePath, { recursive: true, force: true });
      await fs.rm(tempPath, { force: true });
      await fs.rename(backupPath, storePath);
    }
  }

  const queuedResponse = await jsonRequest("/api/admin/jobs", "POST", {
    deviceId, model: "local-test", mode: "code", prompt: "lease persistence rollback"
  });
  assert.equal(queuedResponse.status, 201);
  const jobId = (await queuedResponse.json()).job.id;

  await withStoreWriteFailure(() => jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders));
  const afterFailedClaim = JSON.parse(await readFile(storePath, "utf8"));
  const queued = afterFailedClaim.jobs.find(item => item.id === jobId);
  assert.equal(queued.status, "queued");
  assert.equal(queued.leaseId ?? undefined, undefined);
  assert.equal(queued.leaseWorkerId ?? undefined, undefined);
  assert.equal(queued.leaseExpiresAt ?? undefined, undefined);

  const retryClaim = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(retryClaim.status, 200);
  const claimed = await retryClaim.json();
  assert.equal(claimed.job.id, jobId);
  assert.ok(claimed.lease.id);

  await withStoreWriteFailure(() => jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: claimed.lease.id, output: "must remain retryable"
  }, false, deviceHeaders));
  const afterFailedCompletion = JSON.parse(await readFile(storePath, "utf8"));
  const running = afterFailedCompletion.jobs.find(item => item.id === jobId);
  assert.equal(running.status, "running");
  assert.equal(running.leaseId, claimed.lease.id);
  assert.equal(running.result ?? undefined, undefined);

  const retryResult = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: claimed.lease.id, output: "retry completed"
  }, false, deviceHeaders);
  assert.equal(retryResult.status, 200);
  const completed = JSON.parse(await readFile(storePath, "utf8")).jobs.find(item => item.id === jobId);
  assert.equal(completed.status, "completed");
  assert.equal(completed.leaseId ?? undefined, undefined);
});


test("worker job lease and completion survive a server restart", async () => {
  const deviceHeaders = { Authorization: "Bearer " + deviceToken };
  const queuedResponse = await jsonRequest("/api/admin/jobs", "POST", {
    deviceId, model: "local-test", mode: "code", prompt: "restart lease recovery"
  });
  assert.equal(queuedResponse.status, 201);
  const jobId = (await queuedResponse.json()).job.id;

  const claimResponse = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(claimResponse.status, 200);
  const claim = await claimResponse.json();
  assert.equal(claim.job.id, jobId);
  assert.ok(claim.lease.id);

  await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
  app = await startServer({ dataDir, host: "127.0.0.1", port: 0 });
  baseUrl = "http://127.0.0.1:" + app.address.port;
  const ownerLogin = await jsonRequest("/api/auth/login", "POST", { password: ownerPassword }, false);
  assert.equal(ownerLogin.status, 200);

  const afterRestartPoll = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(afterRestartPoll.status, 200);
  assert.equal((await afterRestartPoll.json()).job, null);

  const completion = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: claim.lease.id, output: "completed after restart"
  }, false, deviceHeaders);
  assert.equal(completion.status, 200);

  const persisted = JSON.parse(await readFile(path.join(dataDir, "store.json"), "utf8"));
  const completed = persisted.jobs.find(item => item.id === jobId);
  assert.equal(completed.status, "completed");
  assert.ok(completed.result && typeof completed.result === "object");
  const detailResponse = await request("/api/admin/jobs/" + jobId);
  assert.equal(detailResponse.status, 200);
  assert.equal((await detailResponse.json()).job.result.output, "completed after restart");
  assert.equal(completed.leaseId ?? undefined, undefined);
  assert.equal(completed.leaseWorkerId ?? undefined, undefined);
  assert.equal(completed.leaseExpiresAt ?? undefined, undefined);
});


test("expired worker lease is reclaimed after server restart and rejects the old result", async () => {
  const deviceHeaders = { Authorization: "Bearer " + deviceToken };
  const queuedResponse = await jsonRequest("/api/admin/jobs", "POST", {
    deviceId, model: "local-test", mode: "code", prompt: "expired lease restart reclaim"
  });
  assert.equal(queuedResponse.status, 201);
  const jobId = (await queuedResponse.json()).job.id;

  const firstClaimResponse = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(firstClaimResponse.status, 200);
  const firstClaim = await firstClaimResponse.json();
  assert.equal(firstClaim.job.id, jobId);
  assert.ok(firstClaim.lease.id);

  await new Promise((resolve, reject) => app.server.close(error => error ? reject(error) : resolve()));
  const storePath = path.join(dataDir, "store.json");
  const store = JSON.parse(await readFile(storePath, "utf8"));
  const persistedJob = store.jobs.find(item => item.id === jobId);
  assert.equal(persistedJob.status, "running");
  assert.equal(persistedJob.leaseId, firstClaim.lease.id);
  persistedJob.leaseExpiresAt = Date.now() - 1000;
  await writeFile(storePath, JSON.stringify(store, null, 2));

  app = await startServer({ dataDir, host: "127.0.0.1", port: 0 });
  baseUrl = "http://127.0.0.1:" + app.address.port;

  const reclaimedResponse = await jsonRequest("/api/devices/next", "POST", {}, false, deviceHeaders);
  assert.equal(reclaimedResponse.status, 200);
  const reclaimed = await reclaimedResponse.json();
  assert.equal(reclaimed.job.id, jobId);
  assert.ok(reclaimed.lease.id);
  assert.notEqual(reclaimed.lease.id, firstClaim.lease.id);

  const staleResult = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: firstClaim.lease.id, output: "stale result must be rejected"
  }, false, deviceHeaders);
  assert.equal(staleResult.status, 409);

  const currentResult = await jsonRequest("/api/devices/jobs/" + jobId + "/result", "POST", {
    leaseId: reclaimed.lease.id, output: "reclaimed after restart"
  }, false, deviceHeaders);
  assert.equal(currentResult.status, 200);

  const finalStore = JSON.parse(await readFile(storePath, "utf8"));
  const completed = finalStore.jobs.find(item => item.id === jobId);
  assert.equal(completed.status, "completed");
  assert.ok(completed.result && typeof completed.result === "object");
  assert.deepEqual(Object.keys(completed.result).sort(), ["data", "iv", "tag"]);
  for (const field of ["iv", "tag", "data"]) {
    assert.equal(typeof completed.result[field], "string");
    assert.match(completed.result[field], /^[A-Za-z0-9+/]+={0,2}$/);
  }
  assert.equal(Buffer.from(completed.result.iv, "base64").length, 12);
  assert.equal(Buffer.from(completed.result.tag, "base64").length, 16);
  const encryptedBytes = Buffer.from(completed.result.data, "base64");
  assert.ok(encryptedBytes.length > 0);
  assert.equal(encryptedBytes.toString("utf8").includes("reclaimed after restart"), false);
  assert.notEqual(encryptedBytes.toString("utf8"), JSON.stringify({ output: "reclaimed after restart" }));
  assert.notEqual(JSON.stringify(completed.result), "reclaimed after restart");
  const ownerLogin = await jsonRequest("/api/auth/login", "POST", { password: ownerPassword }, false);
  assert.equal(ownerLogin.status, 200);
  const detailResponse = await request("/api/admin/jobs/" + jobId);
  assert.equal(detailResponse.status, 200);
  assert.equal((await detailResponse.json()).job.result.output, "reclaimed after restart");
  assert.equal(completed.leaseId ?? undefined, undefined);
  assert.equal(completed.leaseWorkerId ?? undefined, undefined);
  assert.equal(completed.leaseExpiresAt ?? undefined, undefined);
});
