import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getTripoSRChunkSchedule, inspectLocalTripoSR, runTripoSRWithMemoryFallback } from "../lib/local-triposr.mjs";
import { startServer } from "../server.mjs";

const pythonCommand = process.platform === "win32" ? "python" : "python3";
const pythonAvailable = spawnSync(pythonCommand, ["--version"], { stdio: "ignore" }).status === 0;

test("TripoSR readiness reports missing configuration without exposing paths", async () => {
  const status = await inspectLocalTripoSR({ triposrDir: "", triposrModelDir: "" });
  assert.deepEqual(status, {
    ready: false,
    missing: ["ABSHDY_TRIPOSR_DIR", "ABSHDY_TRIPOSR_MODEL_DIR"],
    runtime: null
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
    const probe = async () => ({ ready: true, missing: [], runtime: {
      pythonVersion: "3.12.3", torchVersion: "2.4.1", cudaAvailable: true, gpuMemoryGb: 4
    } });
    const partial = await inspectLocalTripoSR({ triposrDir: source, triposrModelDir: model, triposrRuntimeProbe: probe });
    assert.deepEqual(partial, { ready: false, missing: ["model.ckpt"], runtime: null });
    assert.equal(JSON.stringify(partial).includes(root), false);

    await writeFile(path.join(model, "model.ckpt"), "fixture weights\n");
    const ready = await inspectLocalTripoSR({ triposrDir: source, triposrModelDir: model, triposrRuntimeProbe: probe });
    assert.deepEqual(ready, { ready: true, missing: [], runtime: {
      pythonVersion: "3.12.3", torchVersion: "2.4.1", cudaAvailable: true, gpuMemoryGb: 4
    } });
    assert.equal(JSON.stringify(ready).includes(root), false);

    const missingRuntime = await inspectLocalTripoSR({
      triposrDir: source, triposrModelDir: model,
      triposrRuntimeProbe: async () => ({ ready: false, missing: ["PyTorch"], runtime: null })
    });
    assert.deepEqual(missingRuntime, { ready: false, missing: ["PyTorch"], runtime: null });
    assert.equal(JSON.stringify(missingRuntime).includes(root), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("TripoSR runtime probe verifies Python imports and upstream CLI without exposing paths", {
  skip: !pythonAvailable
}, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-triposr-runtime-"));
  const source = path.join(root, "private-source-path");
  const model = path.join(root, "private-model-path");
  await mkdir(path.join(source, "PIL"), { recursive: true });
  await mkdir(model);
  try {
    await writeFile(path.join(source, "torch.py"), [
      '__version__ = "fixture-torch"',
      "class Cuda:",
      "    def is_available(self): return False",
      "cuda = Cuda()"
    ].join("\n"));
    await writeFile(path.join(source, "PIL", "__init__.py"), "");
    await writeFile(path.join(source, "PIL", "Image.py"), "");
    await writeFile(path.join(source, "omegaconf.py"), [
      "import json",
      "class OmegaConf:",
      "    @staticmethod",
      "    def load(path):",
      "        with open(path) as source: return json.load(source)"
    ].join("\n"));
    const hubModule = path.join(source, "huggingface_hub");
    await mkdir(hubModule);
    await writeFile(path.join(hubModule, "utils.py"), "class LocalEntryNotFoundError(Exception): pass\n");
    await writeFile(path.join(hubModule, "__init__.py"), [
      "from .utils import LocalEntryNotFoundError",
      "from pathlib import Path",
      "import os",
      "def hf_hub_download(repo_id, filename, local_files_only):",
      "    assert repo_id == 'facebook/dino-vitb16' and filename == 'config.json'",
      "    assert local_files_only and os.environ['HF_HUB_OFFLINE'] == '1'",
      "    cache = Path(os.environ['HF_HUB_CACHE'])",
      "    if not (cache / 'fixture-dino-config.flag').is_file(): raise LocalEntryNotFoundError()"
    ].join("\n"));
    await writeFile(path.join(source, "run.py"), [
      "import argparse, os",
      "assert os.environ.get('NUMBA_DISABLE_JIT') == '1'",
      "parser = argparse.ArgumentParser()",
      "parser.add_argument('image', nargs='?')",
      "parser.parse_args()"
    ].join("\n"));
    await writeFile(path.join(model, "config.yaml"), JSON.stringify({
      image_tokenizer_cls: "tsr.models.tokenizers.image.DINOSingleImageTokenizer"
    }));
    await writeFile(path.join(model, "model.ckpt"), "fixture weights\n");
    const cache = path.join(model, "hub-cache");
    await mkdir(cache);
    const options = {
      triposrDir: source, triposrModelDir: model, triposrPython: pythonCommand,
      triposrCheckTimeoutMs: 10000
    };
    assert.deepEqual(await inspectLocalTripoSR(options), {
      ready: false, missing: ["DINO config.json"], runtime: null
    });
    await writeFile(path.join(cache, "fixture-dino-config.flag"), "");
    const status = await inspectLocalTripoSR(options);
    assert.deepEqual(status, {
      ready: true,
      missing: [],
      runtime: {
        pythonVersion: status.runtime.pythonVersion,
        torchVersion: "fixture-torch",
        cudaAvailable: false,
        gpuMemoryGb: null
      }
    });
    assert.match(status.runtime.pythonVersion, /^\d+\.\d+\.\d+/);
    assert.equal(JSON.stringify(status).includes(root), false);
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
      missing: ["ABSHDY_TRIPOSR_DIR", "ABSHDY_TRIPOSR_MODEL_DIR"],
      runtime: null
    });
    assert.equal(JSON.stringify(status).includes(root), false);
    assert.equal(response.headers.get("cache-control"), "no-store");
  } finally {
    if (app.server.listening) await new Promise(resolve => app.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});

test("TripoSR starts with smaller chunks on below-reference GPUs", () => {
  assert.deepEqual(getTripoSRChunkSchedule(3.5), [32]);
  assert.deepEqual(getTripoSRChunkSchedule(4), [64, 32]);
  assert.deepEqual(getTripoSRChunkSchedule(5.9), [64, 32]);
  assert.deepEqual(getTripoSRChunkSchedule(6), [256, 128, 64, 32]);
  assert.deepEqual(getTripoSRChunkSchedule(null), [256, 128, 64, 32]);
});

test("4 GB TripoSR GPU goes from 64 to 32 then CPU on out-of-memory", async () => {
  const attempts = [];
  let resets = 0;
  const result = await runTripoSRWithMemoryFallback(async (device, chunkSize) => {
    attempts.push([device, chunkSize]);
    if (device !== "cpu") throw Object.assign(new Error("CUDA out of memory"), { stderr: "CUDA out of memory" });
  }, async () => { resets += 1; }, true, 4);

  assert.equal(result, "cpu-fallback");
  assert.deepEqual(attempts, [["cuda:0", 64], ["cuda:0", 32], ["cpu", 256]]);
  assert.equal(resets, 2);
});

test("TripoSR retries progressively smaller CUDA chunks before CPU fallback", async () => {
  const attempts = [];
  let resets = 0;
  const result = await runTripoSRWithMemoryFallback(async (device, chunkSize) => {
    attempts.push([device, chunkSize]);
    if (chunkSize !== 64) throw Object.assign(new Error("CUDA out of memory"), { stderr: "CUDA out of memory" });
  }, async () => { resets += 1; }, true);

  assert.equal(result, "cuda-low-memory-64");
  assert.deepEqual(attempts, [["cuda:0", 256], ["cuda:0", 128], ["cuda:0", 64]]);
  assert.equal(resets, 2);
});

test("TripoSR uses CPU directly when CUDA is unavailable", async () => {
  const attempts = [];
  let resets = 0;
  const result = await runTripoSRWithMemoryFallback(async (device, chunkSize) => {
    attempts.push([device, chunkSize]);
  }, async () => { resets += 1; }, false);

  assert.equal(result, "cpu");
  assert.deepEqual(attempts, [["cpu", 256]]);
  assert.equal(resets, 0);
});

test("TripoSR falls back to CPU after all CUDA chunk sizes run out of memory", async () => {
  const attempts = [];
  let resets = 0;
  const result = await runTripoSRWithMemoryFallback(async (device, chunkSize) => {
    attempts.push([device, chunkSize]);
    if (device !== "cpu") throw Object.assign(new Error("CUDA out of memory"), { stderr: "CUDA out of memory" });
  }, async () => { resets += 1; }, true);

  assert.equal(result, "cpu-fallback");
  assert.deepEqual(attempts, [["cuda:0", 256], ["cuda:0", 128], ["cuda:0", 64], ["cuda:0", 32], ["cpu", 256]]);
  assert.equal(resets, 4);
});

test("TripoSR does not retry CUDA failures other than out-of-memory", async () => {
  const expected = Object.assign(new Error("invalid device"), { stderr: "driver mismatch" });
  let resets = 0;
  await assert.rejects(() => runTripoSRWithMemoryFallback(async () => { throw expected; }, async () => { resets += 1; }, true), expected);
  assert.equal(resets, 0);
});
