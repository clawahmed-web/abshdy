import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { parseWorkerServerUrl } from "./worker-server-url.mjs";

const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DEVICE_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function validateWorkerCredential(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Worker credential file is invalid.");
  }
  const allowed = new Set(["serverUrl", "deviceId", "deviceToken", "deviceName", "createdAt"]);
  if (Object.keys(value).some(key => !allowed.has(key)) || Object.keys(value).length !== allowed.size) {
    throw new Error("Worker credential file has an unexpected shape.");
  }
  let serverUrl;
  try {
    serverUrl = parseWorkerServerUrl(value.serverUrl).origin;
  } catch {
    throw new Error("Worker credential contains an invalid server URL.");
  }
  if (typeof value.deviceId !== "string" || !DEVICE_ID.test(value.deviceId)) {
    throw new Error("Worker credential contains an invalid device ID.");
  }
  if (typeof value.deviceToken !== "string" || !DEVICE_TOKEN.test(value.deviceToken) ||
      Buffer.from(value.deviceToken, "base64url").toString("base64url") !== value.deviceToken ||
      Buffer.from(value.deviceToken, "base64url").length !== 32) {
    throw new Error("Worker credential contains an invalid device token.");
  }
  if (typeof value.deviceName !== "string" || !value.deviceName.trim() || value.deviceName.length > 60 || /[\\u0000-\\u001f\\u007f]/.test(value.deviceName)) {
    throw new Error("Worker credential contains an invalid device name.");
  }
  if (typeof value.createdAt !== "string" || !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$/.test(value.createdAt) || !Number.isFinite(Date.parse(value.createdAt))) {
    throw new Error("Worker credential contains an invalid creation timestamp.");
  }
  return {
    serverUrl,
    deviceId: value.deviceId,
    deviceToken: value.deviceToken,
    deviceName: value.deviceName.trim(),
    createdAt: new Date(value.createdAt).toISOString()
  };
}

export async function readWorkerCredential(filePath) {
  let parsed;
  try {
    parsed = JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    throw new Error("Worker credential file is missing or unreadable.");
  }
  return validateWorkerCredential(parsed);
}

export async function writeWorkerCredential(filePath, value) {
  const credential = validateWorkerCredential(value);
  const directory = path.dirname(filePath);
  const temporaryPath = path.join(directory, "." + path.basename(filePath) + ".tmp-" + randomUUID());
  let handle;
  try {
    handle = await fs.open(temporaryPath, "wx", 0o600);
    await handle.writeFile(JSON.stringify(credential, null, 2) + "\n", "utf8");
    await handle.sync();
    await handle.close();
    handle = null;
    await fs.rename(temporaryPath, filePath);
    if (process.platform !== "win32") await fs.chmod(filePath, 0o600);
  } catch {
    if (handle) await handle.close().catch(() => {});
    await fs.unlink(temporaryPath).catch(() => {});
    throw new Error("Could not safely save worker credentials.");
  }
}
