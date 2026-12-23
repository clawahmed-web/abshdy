import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseWorkerServerUrl } from "../lib/worker-server-url.mjs";
import { validateWorkerCredential, writeWorkerCredential } from "../lib/worker-credentials.mjs";
import { workerFetch } from "../lib/worker-http.mjs";

const serverUrl = process.argv[2];
const invite = process.argv[3];
const requestedName = process.argv[4] || os.hostname();
const name = String(requestedName).trim().slice(0, 60);
if (!name || /[\\u0000-\\u001f\\u007f]/.test(name)) {
  console.error("Device name must contain 1–60 printable characters.");
  process.exit(2);
}
if (!serverUrl || !invite) {
  console.error("Usage: node workers/enroll.mjs <server-url> <one-time-invite> [device-name]");
  process.exit(2);
}
const endpoint = parseWorkerServerUrl(serverUrl);
const response = await workerFetch(new URL("/api/devices/enroll", endpoint), {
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
let credential;
try {
  credential = validateWorkerCredential({
    serverUrl: endpoint.origin,
    deviceId: result.deviceId,
    deviceToken: result.deviceToken,
    deviceName: name,
    createdAt: new Date().toISOString()
  });
  await writeWorkerCredential(tokenFile, credential);
} catch (error) {
  console.error("Enrollment succeeded remotely, but local credential storage failed: " + error.message);
  console.error("Revoke this device from the owner panel before retrying enrollment.");
  process.exit(1);
}
console.log("Enrolled device " + credential.deviceName + " (" + credential.deviceId + ").");
console.log("Credential stored locally in " + tokenFile + "; this file is excluded from Git.");
