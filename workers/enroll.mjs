import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const serverUrl = process.argv[2];
const invite = process.argv[3];
const name = process.argv[4] || os.hostname();
if (!serverUrl || !invite) {
  console.error("Usage: node workers/enroll.mjs <server-url> <one-time-invite> [device-name]");
  process.exit(2);
}
const endpoint = new URL(serverUrl);
const local = ["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname);
if (endpoint.protocol !== "https:" && !local) {
  console.error("Remote device enrollment requires HTTPS.");
  process.exit(2);
}
const response = await fetch(new URL("/api/devices/enroll", endpoint), {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ invite, name, capabilities: ["ollama-chat", "code-assistance", "vision"] })
});
const result = await response.json().catch(() => ({}));
if (!response.ok) {
  console.error(result.error || "Enrollment failed.");
  process.exit(1);
}
const dataDir = process.env.ABSHDY_DATA_DIR || path.resolve("data");
await fs.mkdir(dataDir, { recursive: true });
const tokenFile = path.join(dataDir, "worker-token.json");
await fs.writeFile(tokenFile, JSON.stringify({
  serverUrl: endpoint.origin,
  deviceId: result.deviceId,
  deviceToken: result.deviceToken,
  deviceName: name,
  createdAt: new Date().toISOString()
}, null, 2), { mode: 0o600 });
console.log("Enrolled device " + name + " (" + result.deviceId + ").");
console.log("Credential stored locally in " + tokenFile + "; this file is excluded from Git.");
