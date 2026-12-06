import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { chooseWorkerForJob, normalizeWorkerRoutingProfile } from "../lib/local-job-routing.mjs";
import { startServer } from "../server.mjs";

const nowMs = Date.parse("2026-12-06T08:00:00Z");
const recent = new Date(nowMs - 1_000).toISOString();
const stale = new Date(nowMs - 60_000).toISOString();
const model = (name, sizeBytes = 400) => ({ name, sizeBytes });
const device = (id, models, { memoryBudgetBytes = 500, ...overrides } = {}) => ({
  id, lastSeen: recent, routingUpdatedAt: recent, capabilities: ["ollama-chat"],
  routingProfile: { available: true, models, memoryBudgetBytes }, ...overrides
});

test("routing chooses a fresh compatible worker with the shortest queue", () => {
  const devices = [
    device("busy", [model("test:latest")]),
    device("wrong", [model("other:latest")]),
    device("too-small", [model("test:latest")], { memoryBudgetBytes: 399 }),
    device("stale", [model("test:latest")], { routingUpdatedAt: stale }),
    device("revoked", [model("test:latest")], { revokedAt: recent }),
    device("idle", [model("test:latest")])
  ];
  const jobs = [{ deviceId: "busy", status: "running" }, { deviceId: "idle", status: "completed" }];
  const choice = chooseWorkerForJob(devices, jobs, { requestedModel: "test", nowMs });
  assert.equal(choice.device.id, "idle");
  assert.equal(choice.model, "test:latest");
  assert.equal(choice.pendingJobs, 0);
  assert.equal(chooseWorkerForJob(devices, jobs, { requestedModel: "missing", nowMs }), null);
});

test("routing prefers observed memory fit and can select an installed model when none is requested", () => {
  const devices = [
    device("unmeasured", [model("preferred", null)], { memoryBudgetBytes: null }),
    device("known", [model("small", 50), model("right-sized", 450), model("too-large", 550)])
  ];
  const choice = chooseWorkerForJob(devices, [], { nowMs });
  assert.equal(choice.device.id, "known");
  assert.equal(choice.model, "right-sized");
  const clean = normalizeWorkerRoutingProfile({
    available: true, memoryBudgetBytes: -1, models: [
      model(" padded ", -3), model("bad name"), model("padded", 7)
    ]
  });
  assert.deepEqual(clean, { available: true, memoryBudgetBytes: null, models: [model("padded", null)] });
});

test("the owner can route a job to an enrolled worker's reported local model", async () => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "abshdy-job-routing-"));
  let app;
  try {
    app = await startServer({ host: "127.0.0.1", port: 0, dataDir });
    const base = "http://127.0.0.1:" + app.address.port;
    const post = (route, payload, headers = {}) => fetch(base + route, {
      method: "POST", headers: { "content-type": "application/json", origin: base, ...headers },
      body: JSON.stringify(payload)
    });
    const setup = await post("/api/auth/setup", { username: "route-owner", name: "Routing test" });
    assert.equal(setup.status, 201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    await setup.arrayBuffer();
    async function enroll(workerName) {
      const inviteResponse = await post("/api/admin/device-invites", {}, { cookie });
      assert.equal(inviteResponse.status, 201);
      const { inviteToken } = await inviteResponse.json();
      const enrolled = await post("/api/devices/enroll", {
        invite: inviteToken, name: workerName, capabilities: ["ollama-chat"]
      });
      assert.equal(enrolled.status, 201);
      const { deviceId, deviceToken } = await enrolled.json();
      const authorization = "Bearer " + deviceToken;
      const heartbeat = await post("/api/devices/heartbeat", {
        routingProfile: { available: true, memoryBudgetBytes: 500, models: [model("local-test:latest")] }
      }, { authorization });
      assert.equal(heartbeat.status, 200);
      await heartbeat.arrayBuffer();
      return { deviceId, authorization };
    }
    const first = await enroll("First");
    const second = await enroll("Second");
    const manual = await post("/api/admin/jobs", {
      deviceId: first.deviceId, prompt: "Keep this manual."
    }, { cookie });
    assert.equal(manual.status, 201);
    await manual.arrayBuffer();
    const routed = await post("/api/admin/jobs", { deviceId: "auto", model: "local-test", prompt: "Route this." }, { cookie });
    assert.equal(routed.status, 201);
    const selection = await routed.json();
    assert.equal(selection.job.deviceId, second.deviceId);
    assert.equal(selection.routing.model, "local-test:latest");
    const claim = await post("/api/devices/next", {}, { authorization: second.authorization });
    const result = await claim.json();
    assert.equal(result.job.id, selection.job.id);
    assert.equal(result.job.payload.model, "local-test:latest");
    const unavailable = await post("/api/admin/jobs", { deviceId: "auto", model: "unknown", prompt: "Try missing." }, { cookie });
    assert.equal(unavailable.status, 409);
    await unavailable.arrayBuffer();
  } finally {
    if (app?.server.listening) {
      app.server.closeAllConnections();
      await new Promise(resolve => app.server.close(resolve));
    }
    await rm(dataDir, { recursive: true, force: true });
  }
});
