import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { estimateLocalModelMemoryBudget, getHardwareResources, getNvidiaVramGb } from "../lib/hardware-info.mjs";
import { localOllamaBase } from "../lib/local-ollama-url.mjs";
import { runWorker } from "../lib/worker-runtime.mjs";
import { installWorkerProcessSignalHandlers } from "../lib/worker-process-signals.mjs";

async function main() {
  const dataDir = process.env.ABSHDY_DATA_DIR || path.resolve("data");
  const tokenPath = path.join(dataDir, "worker-token.json");
  let token;
  try {
    token = JSON.parse(await fs.readFile(tokenPath, "utf8"));
  } catch {
    console.error("Device is not enrolled. Run workers/enroll.mjs first.");
    process.exitCode = 2;
    return;
  }

  const hardware = await getHardwareResources({
    platform: process.platform,
    hostMemoryBytes: os.totalmem(),
    visibleCpuThreads: os.availableParallelism()
  }).catch(() => ({}));
  const vramGb = getNvidiaVramGb(spawnSync("nvidia-smi", [
    "--query-gpu=memory.total", "--format=csv,noheader,nounits"
  ], { encoding: "utf8", timeout: 3000, windowsHide: true }));
  const memoryBudgetBytes = estimateLocalModelMemoryBudget({ ...hardware, vramGb }).budgetBytes;

  const controller = new AbortController();
  const removeSignalHandlers = installWorkerProcessSignalHandlers({ controller });
  try {
    await runWorker({
      token,
      ollamaUrl: localOllamaBase(),
      memoryBudgetBytes,
      env: process.env,
      signal: controller.signal
    });
  } catch (error) {
    console.error("Worker could not start: " + error.message);
    process.exitCode = 1;
  } finally {
    removeSignalHandlers();
  }
}

const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (import.meta.url === invokedPath) await main();
