import { performance } from "node:perf_hooks";

const TOKEN = "ABSDHY_LOCAL_SMOKE_OK";
const rawUrl = process.env.OLLAMA_URL || "http://127.0.0.1:11434";

function fail(message) {
  console.error("Local Ollama check failed: " + message);
  process.exitCode = 1;
}

async function requestJson(url, options, timeoutMs) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); }
  catch { throw new Error("Ollama returned invalid JSON."); }
  if (!response.ok) throw new Error("Ollama returned HTTP " + response.status + ".");
  return body;
}

try {
  const base = new URL(rawUrl);
  const loopbackNames = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
  if (!["http:", "https:"].includes(base.protocol) ||
      !loopbackNames.has(base.hostname.toLowerCase()) ||
      base.username || base.password || base.search || base.hash || base.pathname !== "/") {
    throw new Error("OLLAMA_URL must point to this computer's loopback Ollama address (localhost or 127.0.0.1). No remote service is contacted.");
  }
  const root = base.href.replace(/\/$/, "");
  const tags = await requestJson(root + "/api/tags", {}, 2500);
  const available = Array.isArray(tags.models) ? tags.models.map(item => item?.name).filter(name => typeof name === "string" && name.trim()) : [];
  if (!available.length) {
    throw new Error("No model is installed in local Ollama. On the PC, install a small model such as qwen3:4b, then run this check again.");
  }
  const requested = (process.env.OLLAMA_MODEL || "").trim();
  const model = requested || available[0];
  if (!available.includes(model)) {
    throw new Error("Requested model is not installed locally. Install it in Ollama or unset OLLAMA_MODEL.");
  }
  const started = performance.now();
  const result = await requestJson(root + "/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Reply with exactly the token " + TOKEN + " and nothing else." }],
      stream: false,
      options: { temperature: 0, num_predict: 32 }
    })
  }, 120000);
  const answer = result.message?.content;
  if (typeof answer !== "string" || !answer.includes(TOKEN)) {
    throw new Error("The installed model did not return the local smoke-test token.");
  }
  console.log("PASS local Ollama chat: " + model + "; " + Math.round(performance.now() - started) + " ms. The test prompt and answer were not saved.");
} catch (error) {
  const message = error?.name === "TimeoutError" || error?.name === "AbortError"
    ? "Timed out. Start Ollama on this PC and retry; the check sends only its fixed test prompt."
    : error?.message === "fetch failed"
      ? "Could not reach local Ollama. Start Ollama on this PC and retry; the check sends only its fixed test prompt."
      : error?.message || "Unexpected local Ollama error.";
  fail(message);
}
