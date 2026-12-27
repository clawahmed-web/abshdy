import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import os from "node:os";

/**
 * A conservative single-process guard for the JSON data directory.
 * Stale locks are intentionally never stolen automatically.
 */
export async function acquireDataDirectoryLock(dataDir, options = {}) {
  if (typeof dataDir !== "string" || !dataDir.trim()) {
    throw new TypeError("A data directory is required.");
  }
  const directory = path.resolve(dataDir);
  await fs.mkdir(directory, { recursive: true });
  const lockPath = path.join(directory, ".abshdy-server.lock");
  const token = (options.randomUUID || crypto.randomUUID)();
  let created = false;

  try {
    await fs.mkdir(lockPath);
    created = true;
  } catch (error) {
    if (error.code === "EEXIST") {
      const locked = new Error("The Abshdy data directory is already locked by another server process.");
      locked.code = "ABSHDY_DATA_DIRECTORY_LOCKED";
      throw locked;
    }
    throw error;
  }

  const owner = {
    version: 1,
    token,
    pid: process.pid,
    hostname: os.hostname(),
    startedAt: new Date().toISOString()
  };
  const writeOwnerFile = options.writeOwnerFile || fs.writeFile;
  try {
    await writeOwnerFile(path.join(lockPath, "owner.json"), JSON.stringify(owner), {
      flag: "wx",
      mode: 0o600
    });
  } catch (error) {
    // Keep an incomplete lock fail-closed. Removing it here could erase a
    // replacement directory created by another actor after mkdir succeeded.
    // An operator must inspect the data directory before manual cleanup.
    throw error;
  }

  let released = false;
  return {
    lockPath,
    async release() {
      if (released) return false;
      let owner;
      try {
        owner = JSON.parse(await fs.readFile(path.join(lockPath, "owner.json"), "utf8"));
      } catch {
        return false;
      }
      if (owner?.token !== token) return false;
      await fs.rm(lockPath, { recursive: true, force: false });
      released = true;
      return true;
    }
  };
}
