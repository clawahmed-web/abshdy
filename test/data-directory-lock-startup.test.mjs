import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { access, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { startServer } from "../server.mjs";

test("releases the data-directory lock when the requested listen port is unavailable", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-lock-listen-failure-"));
  const blocker = createServer();
  let app;
  try {
    await new Promise((resolve, reject) => {
      blocker.once("error", reject);
      blocker.listen(0, "127.0.0.1", resolve);
    });
    const { port } = blocker.address();
    await assert.rejects(
      startServer({ dataDir: root, host: "127.0.0.1", port }),
      error => error.code === "EADDRINUSE"
    );
    await assert.rejects(
      access(path.join(root, ".abshdy-server.lock")),
      error => error.code === "ENOENT"
    );

    await new Promise((resolve, reject) => blocker.close(error => error ? reject(error) : resolve()));
    app = await startServer({ dataDir: root, host: "127.0.0.1", port: 0 });
    assert.equal(app.server.listening, true);
  } finally {
    if (app?.server?.listening) await new Promise(resolve => app.server.close(resolve));
    if (blocker.listening) await new Promise(resolve => blocker.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});
