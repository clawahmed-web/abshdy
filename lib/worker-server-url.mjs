const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function parseWorkerServerUrl(value) {
  if (typeof value !== "string" || !value.trim()) throw new Error("A worker server URL is required.");
  let endpoint;
  try {
    endpoint = new URL(value.trim());
  } catch {
    throw new Error("Worker server URL must be a valid absolute URL.");
  }
  if (endpoint.protocol !== "https:" && endpoint.protocol !== "http:") {
    throw new Error("Worker server URL must use HTTP or HTTPS.");
  }
  if (endpoint.username || endpoint.password) {
    throw new Error("Worker server URL must not contain embedded credentials.");
  }
  if (endpoint.pathname !== "/" || endpoint.search || endpoint.hash) {
    throw new Error("Worker server URL must be an origin without a path, query, or fragment.");
  }
  const local = LOOPBACK_HOSTS.has(endpoint.hostname.toLowerCase());
  if (endpoint.protocol !== "https:" && !local) {
    throw new Error("Remote worker connections require HTTPS.");
  }
  return endpoint;
}
