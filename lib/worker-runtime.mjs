import { normalizeWorkerRoutingProfile } from "./local-job-routing.mjs";
import { parseWorkerServerUrl } from "./worker-server-url.mjs";
import { workerFetch } from "./worker-http.mjs";
import { startWorkerHeartbeat } from "./worker-heartbeat.mjs";

const systemPrompt = mode => mode === "code" ?
  "You are Abshdy, a multilingual programming and database assistant. Explain risks; do not claim execution." :
  mode === "vision" ? "You are Abshdy. Describe visible evidence and uncertainty." :
    "You are Abshdy. Reply in the user's language, including Egyptian Arabic.";

function requestSignal(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

export function waitForWorkerDelay(ms, signal) {
  return new Promise(resolve => {
    if (signal?.aborted) return resolve();
    let timer;
    const finish = () => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", finish);
      resolve();
    };
    timer = setTimeout(finish, Math.max(0, ms));
    signal?.addEventListener("abort", finish, { once: true });
  });
}

// Injectable process core: importing this module never reads a token file,
// probes hardware, opens a network connection, or starts a background loop.
export async function runWorker({
  token,
  ollamaUrl = "http://127.0.0.1:11434",
  memoryBudgetBytes = 0,
  env = process.env,
  fetchImpl = fetch,
  wait = waitForWorkerDelay,
  startHeartbeat = startWorkerHeartbeat,
  signal,
  logger = console
} = {}) {
  if (!token || typeof token !== "object" ||
      typeof token.deviceToken !== "string" || !token.deviceToken ||
      typeof token.deviceName !== "string") {
    throw new Error("A valid enrolled worker token is required.");
  }
  const serverUrl = parseWorkerServerUrl(token.serverUrl);
  const localOllamaUrl = String(ollamaUrl).replace(/\/+$/, "");
  const authHeaders = {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + token.deviceToken
  };
  let pollAttempts = 0;
  let completedJobs = 0;

  async function sendResult(jobId, leaseId, output, error) {
    const response = await workerFetch(
      new URL("/api/devices/jobs/" + encodeURIComponent(jobId) + "/result", serverUrl),
      {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          leaseId,
          output: String(output || "").slice(0, 50000),
          error: error ? String(error).slice(0, 500) : null
        }),
        signal: requestSignal(signal, 15000)
      },
      fetchImpl
    );
    if (!response.ok) throw new Error("Could not submit job result (" + response.status + ").");
  }

  async function sendRoutingHeartbeat() {
    let inventory = null;
    try {
      const response = await fetchImpl(localOllamaUrl + "/api/tags", {
        signal: requestSignal(signal, 5000),
        redirect: "error"
      });
      if (response.ok) inventory = await response.json();
    } catch {
      if (signal?.aborted) return;
    }
    if (signal?.aborted) return;
    const available = Array.isArray(inventory?.models);
    const models = available ?
      inventory.models.slice(0, 128).map(model => ({ name: model?.name, sizeBytes: model?.size })) : [];
    const routingProfile = normalizeWorkerRoutingProfile({ available, models, memoryBudgetBytes });
    const response = await workerFetch(new URL("/api/devices/heartbeat", serverUrl), {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ routingProfile }),
      signal: requestSignal(signal, 5000)
    }, fetchImpl);
    if (!response.ok) throw new Error("Scheduler returned HTTP " + response.status);
  }

  const stopHeartbeat = signal?.aborted ? null : startHeartbeat({
    send: sendRoutingHeartbeat,
    intervalMs: 20000,
    retryMs: 5000,
    onError: error => logger.error?.("Worker heartbeat problem: " + error.message)
  });

  if (!signal?.aborted) logger.log?.("Abshdy worker online as " + token.deviceName + ".");
  try {
    while (!signal?.aborted) {
      try {
        pollAttempts += 1;
        const response = await workerFetch(new URL("/api/devices/next", serverUrl), {
          method: "POST",
          headers: authHeaders,
          body: "{}",
          signal: requestSignal(signal, 15000)
        }, fetchImpl);
        if (!response.ok) throw new Error("Scheduler returned HTTP " + response.status);
        const data = await response.json();
        if (!data.job) {
          await wait(data.pollAfterMs || 3000, signal);
          continue;
        }

        if (!data.lease || typeof data.lease.id !== "string" || !data.lease.id) {
          throw new Error("Scheduler response omitted the required job lease.");
        }
        const job = data.job;
        try {
          const model = job.payload?.model || env.OLLAMA_MODEL;
          if (!model) throw new Error("Set OLLAMA_MODEL or choose a model when queuing the job.");
          const resultResponse = await fetchImpl(localOllamaUrl + "/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model,
              messages: [
                { role: "system", content: systemPrompt(job.payload?.mode) },
                { role: "user", content: job.payload?.prompt || "" }
              ],
              stream: false
            }),
            signal: requestSignal(signal, 180000),
            redirect: "error"
          });
          const result = await resultResponse.json().catch(() => ({}));
          if (!resultResponse.ok) throw new Error(result.error || "Ollama returned HTTP " + resultResponse.status);
          await sendResult(job.id, data.lease?.id, result.message?.content || "");
          completedJobs += 1;
          logger.log?.("Finished job " + String(job.id || "").slice(0, 8) + ".");
        } catch (error) {
          // Cancellation is not a model failure. Do not attempt a result write
          // with an already-aborted signal or emit a misleading failure log.
          if (signal?.aborted) break;
          await sendResult(job.id, data.lease?.id, "", error.message).catch(() => {});
          logger.error?.("Job failed: " + error.message);
        }
      } catch (error) {
        if (signal?.aborted) break;
        logger.error?.("Worker connection problem: " + error.message);
        await wait(5000, signal);
      }
    }
  } finally {
    stopHeartbeat?.();
  }
  return { pollAttempts, completedJobs };
}
