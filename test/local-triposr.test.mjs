import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { inspectLocalTripoSR } from "../lib/local-triposr.mjs";
import { startServer } from "../server.mjs";

test("TripoSR readiness reports missing configuration without exposing paths", async () => {
  const status = await inspectLocalTripoSR({ triposrDir: "", triposrModelDir: "" });
  assert.deepEqual(status, {
    ready: false,
    missing: ["ABSHDY_TRIPOSR_DIR", "ABSHDY_TRIPOSR_MODEL_DIR"]
  });
});

test("TripoSR readiness lists missing file names and becomes ready when the required files exist", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-triposr-readiness-"));
  const source = path.join(root, "private-source-path");
  const model = path.join(root, "private-model-path");
  await mkdir(source);
  await mkdir(model);
  try {
    await writeFile(path.join(source, "run.py"), "# fixture\n");
    await writeFile(path.join(model, "config.yaml"), "model: fixture\n");
    const partial = await inspectLocalTripoSR({ triposrDir: source, triposrModelDir: model });
    assert.deepEqual(partial, { ready: false, missing: ["model.ckpt"] });
    assert.equal(JSON.stringify(partial).includes(root), false);

    await writeFile(path.join(model, "model.ckpt"), "fixture weights\n");
    const ready = await inspectLocalTripoSR({ triposrDir: source, triposrModelDir: model });
    assert.deepEqual(ready, { ready: true, missing: [] });
    assert.equal(JSON.stringify(ready).includes(root), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("local TripoSR status API returns safe readiness labels without requiring sign-in", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-triposr-api-"));
  const app = await startServer({
    dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0,
    triposrDir: "", triposrModelDir: ""
  });
  try {
    const response = await fetch("http://127.0.0.1:" + app.address.port + "/api/mesh/status");
    const status = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(status, {
      ready: false,
      missing: ["ABSHDY_TRIPOSR_DIR", "ABSHDY_TRIPOSR_MODEL_DIR"]
    });
    assert.equal(JSON.stringify(status).includes(root), false);
    assert.equal(response.headers.get("cache-control"), "no-store");
  } finally {
    if (app.server.listening) await new Promise(resolve => app.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});
