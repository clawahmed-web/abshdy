import { constants as fsConstants, promises as fs } from "node:fs";
import path from "node:path";

const MAX_OWNER_RECORD_BYTES = 16 * 1024;

/**
 * Read-only inspection of the server lock.
 * This function never probes PID liveness and never removes or modifies files.
 */
export async function inspectDataDirectoryLock(dataDir) {
  if (typeof dataDir !== "string" || !dataDir.trim()) {
    throw new TypeError("A data directory is required.");
  }
  const lockPath = path.join(path.resolve(dataDir), ".abshdy-server.lock");
  let lockStat;
  try {
    lockStat = await fs.lstat(lockPath);
  } catch (error) {
    if (error.code === "ENOENT") return { state: "absent", lockPath };
    throw error;
  }
  if (!lockStat.isDirectory() || lockStat.isSymbolicLink()) {
    return { state: "unsafe-lock-path", lockPath };
  }

  const ownerPath = path.join(lockPath, "owner.json");
  let ownerStat;
  try {
    ownerStat = await fs.lstat(ownerPath);
  } catch (error) {
    if (error.code === "ENOENT") return { state: "incomplete", lockPath };
    throw error;
  }
  if (!ownerStat.isFile() || ownerStat.isSymbolicLink()) {
    return { state: "unsafe-owner-record", lockPath };
  }
  if (ownerStat.size > MAX_OWNER_RECORD_BYTES) {
    return { state: "oversized-owner-record", lockPath };
  }

  let ownerText;
  let handle;
  try {
    const noFollow = fsConstants.O_NOFOLLOW ?? 0;
    handle = await fs.open(ownerPath, fsConstants.O_RDONLY | noFollow);
    const openedStat = await handle.stat();
    const currentLockStat = await fs.lstat(lockPath);
    if (!openedStat.isFile() || openedStat.isSymbolicLink() ||
        openedStat.dev !== ownerStat.dev || openedStat.ino !== ownerStat.ino ||
        currentLockStat.isSymbolicLink() || !currentLockStat.isDirectory() ||
        currentLockStat.dev !== lockStat.dev || currentLockStat.ino !== lockStat.ino) {
      return { state: "unsafe-owner-record", lockPath };
    }
    if (openedStat.size > MAX_OWNER_RECORD_BYTES) {
      return { state: "oversized-owner-record", lockPath };
    }
    const buffer = Buffer.alloc(MAX_OWNER_RECORD_BYTES + 1);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead > MAX_OWNER_RECORD_BYTES) {
      return { state: "oversized-owner-record", lockPath };
    }
    ownerText = buffer.subarray(0, bytesRead).toString("utf8");
  } catch (error) {
    if (error.code === "ELOOP" || error.code === "EMLINK") {
      return { state: "unsafe-owner-record", lockPath };
    }
    if (error.code === "ENOENT") return { state: "incomplete", lockPath };
    throw error;
  } finally {
    await handle?.close();
  }

  let owner;
  try {
    owner = JSON.parse(ownerText);
  } catch {
    return { state: "malformed-owner-record", lockPath };
  }
  const valid = owner && typeof owner === "object" && !Array.isArray(owner) &&
    owner.version === 1 && typeof owner.token === "string" && owner.token.length >= 16 &&
    Number.isSafeInteger(owner.pid) && owner.pid > 0 &&
    typeof owner.hostname === "string" && owner.hostname.length > 0 &&
    typeof owner.startedAt === "string" && Number.isFinite(Date.parse(owner.startedAt));
  if (!valid) return { state: "invalid-owner-record", lockPath };

  // A valid record is not proof that its process is alive or dead. PID reuse,
  // containers and remote filesystems make automatic liveness decisions unsafe.
  return {
    state: "owner-record-present",
    lockPath,
    owner: { pid: owner.pid, hostname: owner.hostname, startedAt: owner.startedAt },
    automaticRecoveryAllowed: false
  };
}
