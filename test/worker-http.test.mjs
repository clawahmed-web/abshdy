import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { workerFetch } from "../lib/worker-http.mjs";

test("worker HTTP client rejects redirects before forwarding credentials or bodies", async () => {
  let targetHits = 0;
  const target = createServer((_req, res) => {
    targetHits++;
    res.writeHead(200, { "content-type": "application/json" });
    res.end("{}");
  });
  const redirector = createServer((_req, res) => {
    res.writeHead(307, { Location: "http://127.0.0.1:" + target.address().port + "/capture" });
    res.end();
  });
  try {
    await new Promise(resolve => target.listen(0, "127.0.0.1", resolve));
    await new Promise(resolve => redirector.listen(0, "127.0.0.1", resolve));
    await assert.rejects(workerFetch("http://127.0.0.1:" + redirector.address().port + "/enroll", {
      method: "POST",
      headers: { Authorization: "Bearer secret-device-token", "Content-Type": "application/json" },
      body: JSON.stringify({ invite: "one-time-secret" })
    }));
    assert.equal(targetHits, 0);
  } finally {
    redirector.closeAllConnections();
    target.closeAllConnections();
    await new Promise(resolve => redirector.close(resolve));
    await new Promise(resolve => target.close(resolve));
  }
});
