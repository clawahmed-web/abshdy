import test from "node:test";
import assert from "node:assert/strict";
import { runWorker } from "../lib/worker-runtime.mjs";

function response(status, body = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  };
}

test("worker runtime recovers from a scheduler failure, completes a job, and stops heartbeat", async () => {
  const controller = new AbortController();
  const calls = [];
  const logs = [];
  let polls = 0;
  let stopped = 0;
  let heartbeatPromise;
  const fetchImpl = async (input, options = {}) => {
    const url = String(input);
    calls.push({ url, options });
    assert.equal(options.redirect, "error", "all worker network requests must reject redirects");

    if (url.endsWith("/api/tags")) {
      return response(200, { models: [{ name: "qwen3:4b", size: 1024 }, { name: "qwen3:4b", size: 1024 }] });
    }
    if (url.endsWith("/api/devices/heartbeat")) return response(204);
    if (url.endsWith("/api/devices/next")) {
      polls += 1;
      if (polls === 1) return response(503);
      if (polls === 2) return response(200, {
        job: { id: "job-12345678", payload: { model: "qwen3:4b", mode: "chat", prompt: "hello" } },
        lease: { id: "lease-success-123", expiresAt: Date.now() + 60000 }
      });
      controller.abort();
      return response(200, {});
    }
    if (url.endsWith("/api/chat")) {
      assert.equal(JSON.parse(options.body).model, "qwen3:4b");
      return response(200, { message: { content: "hello from local model" } });
    }
    if (url.endsWith("/api/devices/jobs/job-12345678/result")) {
      const result = JSON.parse(options.body);
      assert.equal(result.leaseId, "lease-success-123");
      assert.equal(result.output, "hello from local model");
      assert.equal(result.error, null);
      controller.abort();
      return response(204);
    }
    throw new Error("Unexpected worker request: " + url);
  };
  const result = await runWorker({
    token: { serverUrl: "http://127.0.0.1:8787", deviceToken: "fixture-token", deviceName: "fixture-worker" },
    ollamaUrl: "http://127.0.0.1:11434",
    memoryBudgetBytes: 4096,
    fetchImpl,
    signal: controller.signal,
    wait: async ms => { logs.push("wait:" + ms); },
    startHeartbeat: ({ send }) => {
      heartbeatPromise = send();
      return () => { stopped += 1; };
    },
    logger: { log: message => logs.push(message), error: message => logs.push(message) }
  });
  await heartbeatPromise;

  assert.deepEqual(result, { pollAttempts: 2, completedJobs: 1 });
  assert.equal(polls, 2);
  assert.equal(stopped, 1);
  assert.ok(logs.includes("wait:5000"), "a transient scheduler failure must enter retry delay");
  assert.equal(calls.filter(call => call.url.endsWith("/api/devices/heartbeat")).length, 1);
  assert.equal(calls.filter(call => call.url.endsWith("/api/devices/jobs/job-12345678/result")).length, 1);
});

test("worker runtime reports local model failures to the scheduler and continues polling", async () => {
  const controller = new AbortController();
  const calls = [];
  let polls = 0;
  const fetchImpl = async (input, options = {}) => {
    const url = String(input);
    calls.push({ url, options });
    if (url.endsWith("/api/tags")) return response(200, { models: [] });
    if (url.endsWith("/api/devices/heartbeat")) return response(204);
    if (url.endsWith("/api/devices/next")) {
      polls += 1;
      if (polls === 1) return response(200, {
        job: { id: "job-failure", payload: { model: "missing-model", prompt: "hello" } },
        lease: { id: "lease-failure-123", expiresAt: Date.now() + 60000 }
      });
      controller.abort();
      return response(200, {});
    }
    if (url.endsWith("/api/chat")) return response(503, { error: "local model unavailable" });
    if (url.endsWith("/api/devices/jobs/job-failure/result")) {
      const result = JSON.parse(options.body);
      assert.equal(result.leaseId, "lease-failure-123");
      assert.equal(result.output, "");
      assert.match(result.error, /local model unavailable/);
      return response(204);
    }
    throw new Error("Unexpected worker request: " + url);
  };
  const result = await runWorker({
    token: { serverUrl: "http://127.0.0.1:8787", deviceToken: "fixture-token", deviceName: "fixture-worker" },
    fetchImpl,
    signal: controller.signal,
    wait: async () => {},
    startHeartbeat: () => () => {},
    logger: { log() {}, error() {} }
  });
  assert.equal(result.completedJobs, 0);
  assert.equal(polls, 2);
  assert.equal(calls.filter(call => call.url.endsWith("/api/devices/jobs/job-failure/result")).length, 1);
});

test("worker runtime validates enrollment token and server URL before network access", async () => {
  let requests = 0;
  await assert.rejects(runWorker({
    token: { serverUrl: "http://remote.example", deviceToken: "fixture-token", deviceName: "fixture" },
    fetchImpl: async () => { requests += 1; },
    startHeartbeat: () => () => {},
    logger: { log() {}, error() {} }
  }), /HTTPS/);
  assert.equal(requests, 0);
});


test("worker CLI entrypoint is safe to import without an enrolled token file", async () => {
  const imported = await import("../workers/ollama-worker.mjs?import-safety-check");
  assert.equal(imported, await import("../workers/ollama-worker.mjs?import-safety-check"));
});


test("an already-aborted worker exits without logging online, starting heartbeat, or polling", async () => {
  const controller = new AbortController();
  controller.abort();
  let requests = 0;
  let heartbeats = 0;
  const logs = [];
  const result = await runWorker({
    token: { serverUrl: "http://127.0.0.1:8787", deviceToken: "fixture-token", deviceName: "fixture-worker" },
    fetchImpl: async () => { requests += 1; throw new Error("network must not be used"); },
    signal: controller.signal,
    startHeartbeat: () => { heartbeats += 1; return () => {}; },
    logger: { log: message => logs.push(message), error: message => logs.push(message) }
  });
  assert.deepEqual(result, { pollAttempts: 0, completedJobs: 0 });
  assert.equal(requests, 0);
  assert.equal(heartbeats, 0);
  assert.equal(logs.some(message => message.includes("worker online")), false);
});

test("worker delay resolves promptly when its abort signal fires", async () => {
  const { waitForWorkerDelay } = await import("../lib/worker-runtime.mjs");
  const controller = new AbortController();
  const started = Date.now();
  const pending = waitForWorkerDelay(60000, controller.signal);
  controller.abort();
  await pending;
  assert.ok(Date.now() - started < 1000, "abort should not wait for the full polling delay");
});


test("worker cancellation during local inference does not report a model failure", async () => {
  const controller = new AbortController();
  const calls = [];
  const logs = [];
  let stopped = 0;
  const fetchImpl = async (input, options = {}) => {
    const url = String(input);
    calls.push({ url, options });
    if (url.endsWith("/api/devices/next")) {
      return response(200, {
        job: { id: "job-cancelled", payload: { model: "qwen3:4b", prompt: "long task" } },
        lease: { id: "lease-cancel-123", expiresAt: Date.now() + 60000 }
      });
    }
    if (url.endsWith("/api/chat")) {
      controller.abort();
      throw new DOMException("The operation was aborted.", "AbortError");
    }
    if (url.endsWith("/api/devices/jobs/job-cancelled/result")) {
      throw new Error("A cancelled job must not submit a result.");
    }
    throw new Error("Unexpected worker request: " + url);
  };
  const result = await runWorker({
    token: { serverUrl: "http://127.0.0.1:8787", deviceToken: "fixture-token", deviceName: "fixture-worker" },
    fetchImpl,
    signal: controller.signal,
    startHeartbeat: () => () => { stopped += 1; },
    logger: { log: message => logs.push(message), error: message => logs.push(message) }
  });

  assert.deepEqual(result, { pollAttempts: 1, completedJobs: 0 });
  assert.equal(calls.filter(call => call.url.endsWith("/api/devices/jobs/job-cancelled/result")).length, 0);
  assert.equal(stopped, 1, "heartbeat must stop when the runtime is cancelled");
  assert.equal(logs.some(message => message.includes("Job failed:")), false);
});

test("worker refuses to run a job when the scheduler omits its lease", async () => {
  const controller = new AbortController();
  const calls = [];
  const logs = [];
  let polls = 0;
  const fetchImpl = async (input, options = {}) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/api/devices/next")) {
      polls += 1;
      if (polls === 1) return response(200, {
        job: { id: "job-without-lease", payload: { model: "qwen3:4b", prompt: "must not run" } }
      });
      controller.abort();
      return response(200, {});
    }
    if (url.endsWith("/api/chat")) throw new Error("inference must not start without a lease");
    if (url.endsWith("/api/tags")) return response(200, { models: [] });
    if (url.endsWith("/api/devices/heartbeat")) return response(204);
    throw new Error("Unexpected worker request: " + url);
  };
  await runWorker({
    token: { serverUrl: "http://127.0.0.1:8787", deviceToken: "fixture-token", deviceName: "fixture-worker" },
    fetchImpl,
    signal: controller.signal,
    wait: async () => { controller.abort(); },
    startHeartbeat: () => () => {},
    logger: { log() {}, error: message => logs.push(message) }
  });
  assert.equal(calls.some(url => url.endsWith("/api/chat")), false);
  assert.ok(logs.some(message => String(message).includes("omitted the required job lease")));
});
