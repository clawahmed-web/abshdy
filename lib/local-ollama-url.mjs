const LOOPBACK_HOSTS = new Set(["127.0.0.1", "[::1]"]);

export function localOllamaUrl(rawUrl = process.env.OLLAMA_URL) {
  let endpoint;
  try { endpoint = new URL(rawUrl || "http://127.0.0.1:11434"); } catch {
    throw new Error("OLLAMA_URL must be a valid local loopback URL.");
  }
  if (endpoint.protocol !== "http:" || !LOOPBACK_HOSTS.has(endpoint.hostname) ||
      endpoint.username || endpoint.password || endpoint.pathname !== "/" || endpoint.search || endpoint.hash) {
    throw new Error("OLLAMA_URL must use this device's HTTP loopback address: 127.0.0.1 or ::1. No remote service is contacted.");
  }
  return endpoint;
}

export function localOllamaBase(rawUrl = process.env.OLLAMA_URL) {
  return localOllamaUrl(rawUrl).origin;
}
