import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { estimateLocalModelMemoryBudget, getHardwareResources, getNvidiaVramGb } from "../lib/hardware-info.mjs";
import { normalizeWorkerRoutingProfile } from "../lib/local-job-routing.mjs";
import { localOllamaBase } from "../lib/local-ollama-url.mjs";

const dataDir = process.env.ABSHDY_DATA_DIR || path.resolve("data");
const tokenPath = path.join(dataDir, "worker-token.json");
let token;
try {
  token = JSON.parse(await fs.readFile(tokenPath, "utf8"));
} catch {
  console.error("Device is not enrolled. Run workers/enroll.mjs first.");
  process.exit(2);
}
const serverUrl = new URL(token.serverUrl);
const local = ["127.0.0.1", "[::1]"].includes(serverUrl.hostname);
if (serverUrl.protocol !== "https:" && !local) {
  console.error("Remote worker connections require HTTPS.");
  process.exit(2);
}
const ollamaUrl = localOllamaBase();
const authHeaders = { "Content-Type": "application/json", "Authorization": "Bearer " + token.deviceToken };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const systemPrompt = mode => mode === "code" ?
  "You are Abshdy, a multilingual programming and database assistant. Explain risks; do not claim execution." :
  mode === "vision" ? "You are Abshdy. Describe visible evidence and uncertainty." :
    "You are Abshdy. Reply in the user's language, including Egyptian Arabic.";

async function sendResult(jobId, output, error) {
  const response = await fetch(new URL("/api/devices/jobs/" + encodeURIComponent(jobId) + "/result", serverUrl), {
    method: "POST", headers: authHeaders,
    body: JSON.stringify({ output: String(output || "").slice(0, 50000), error: error ? String(error).slice(0, 500) : null })
  });
  if (!response.ok) throw new Error("Could not submit job result (" + response.status + ").");
}

const hardware = await getHardwareResources({
  platform: process.platform,
  hostMemoryBytes: os.totalmem(),
  visibleCpuThreads: os.availableParallelism()
}).catch(() => ({}));
const vramGb = getNvidiaVramGb(spawnSync("nvidia-smi", ["--query-gpu=memory.total", "--format=csv,noheader,nounits"],
  { encoding: "utf8", timeout: 3000, windowsHide: true }));
const memoryBudgetBytes = estimateLocalModelMemoryBudget({ ...hardware, vramGb }).budgetBytes;
let heartbeatPending = false;
async function sendRoutingHeartbeat() {
  if (heartbeatPending) return;
  heartbeatPending = true;
  try {
    const inventory = await fetch(ollamaUrl + "/api/tags", {
      signal: AbortSignal.timeout(5000), redirect: "error"
    }).then(response => response.ok ? response.json() : null).catch(() => null);
    const available = Array.isArray(inventory?.models);
    const models = available ? inventory.models.slice(0, 128).map(model => ({ name: model?.name, sizeBytes: model?.size })) : [];
    const routingProfile = normalizeWorkerRoutingProfile({ available, models, memoryBudgetBytes });
    const response = await fetch(new URL("/api/devices/heartbeat", serverUrl), {
      method: "POST", headers: authHeaders, redirect: "error",
      body: JSON.stringify({ routingProfile }), signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error("Scheduler returned HTTP " + response.status);
  } catch (error) {
    console.error("Worker heartbeat problem: " + error.message);
  } finally {
    heartbeatPending = false;
  }
}
void sendRoutingHeartbeat();
setInterval(sendRoutingHeartbeat, 20000).unref();

console.log("Abshdy worker online as " + token.deviceName + ".");
while (true) {
  try {
    const response = await fetch(new URL("/api/devices/next", serverUrl), {
      method: "POST", headers: authHeaders, body: "{}"
    });
    if (!response.ok) throw new Error("Scheduler returned HTTP " + response.status);
    const data = await response.json();
    if (!data.job) {
      await wait(data.pollAfterMs || 3000);
      continue;
    }
    const job = data.job;
    try {
      const model = job.payload.model || process.env.OLLAMA_MODEL;
      if (!model) throw new Error("Set OLLAMA_MODEL or choose a model when queuing the job.");
      const resultResponse = await fetch(ollamaUrl + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt(job.payload.mode) },
            { role: "user", content: job.payload.prompt }
          ],
          stream: false
        }),
        signal: AbortSignal.timeout(180000),
        redirect: "error"
      });
      const result = await resultResponse.json().catch(() => ({}));
      if (!resultResponse.ok) throw new Error(result.error || "Ollama returned HTTP " + resultResponse.status);
      await sendResult(job.id, result.message?.content || "");
      console.log("Finished job " + job.id.slice(0, 8) + ".");
    } catch (error) {
      await sendResult(job.id, "", error.message).catch(() => {});
      console.error("Job failed: " + error.message);
    }
  } catch (error) {
    console.error("Worker connection problem: " + error.message);
    await wait(5000);
  }
}
