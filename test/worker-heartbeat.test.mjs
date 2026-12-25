import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { startWorkerHeartbeat } from "../lib/worker-heartbeat.mjs";
import { workerFetch } from "../lib/worker-http.mjs";

async function withServer(handler, run) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    await run("http://127.0.0.1:" + server.address().port);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

function waitFor(predicate, timeoutMs = 1500) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      if (predicate()) return resolve();
      if (Date.now() - started >= timeoutMs) return reject(new Error("Timed out waiting for heartbeat fixture."));
      setTimeout(poll, 5);
    };
    poll();
  });
}

test("worker heartbeat retries a transient scheduler failure and resumes normal cadence", async () => {
  let attempts = 0;
  const errors = [];
  await withServer((_req, res) => {
    attempts++;
    res.writeHead(attempts === 1 ? 503 : 204);
    res.end();
  }, async origin => {
    const stop = startWorkerHeartbeat({
      retryMs: 10,
      intervalMs: 60_000,
      onError: error => errors.push(error.message),
      send: async () => {
        const response = await workerFetch(origin + "/api/devices/heartbeat", {
          method: "POST",
          headers: { Authorization: "Bearer disposable-fixture-token" },
          body: "{}"
        });
        if (!response.ok) throw new Error("Scheduler returned HTTP " + response.status);
      }
    });
    try {
      await waitFor(() => attempts === 2);
      assert.equal(attempts, 2);
      assert.deepEqual(errors, ["Scheduler returned HTTP 503"]);
    } finally {
      stop();
    }
  });
});

test("worker heartbeat never overlaps requests when a request is slower than its cadence", async () => {
  let active = 0;
  let maximumActive = 0;
  let attempts = 0;
  await withServer((_req, res) => {
    attempts++;
    active++;
    maximumActive = Math.max(maximumActive, active);
    setTimeout(() => {
      active--;
      res.writeHead(204);
      res.end();
    }, 25);
  }, async origin => {
    const stop = startWorkerHeartbeat({
      retryMs: 5,
      intervalMs: 5,
      send: async () => {
        const response = await workerFetch(origin + "/heartbeat", { method: "POST", body: "{}" });
        if (!response.ok) throw new Error("Unexpected heartbeat status.");
      }
    });
    try {
      await waitFor(() => attempts >= 2);
      assert.equal(maximumActive, 1);
    } finally {
      stop();
    }
  });
});

test("stopping the worker heartbeat cancels a scheduled retry", async () => {
  let attempts = 0;
  await withServer((_req, res) => {
    attempts++;
    res.writeHead(503);
    res.end();
  }, async origin => {
    const stop = startWorkerHeartbeat({
      retryMs: 20,
      send: async () => {
        const response = await workerFetch(origin + "/heartbeat", { method: "POST", body: "{}" });
        if (!response.ok) throw new Error("Scheduler unavailable.");
      }
    });
    await waitFor(() => attempts === 1);
    stop();
    await new Promise(resolve => setTimeout(resolve, 60));
    assert.equal(attempts, 1);
  });
});
