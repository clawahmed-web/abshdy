import { promises as fs } from "node:fs";
import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readZipEntries } from "./package.mjs";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMP_PREFIX = "abshdy-v1-restore-drill-";

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

function normalizedEntries(entries) {
  return [...entries].map(([archiveName, data]) => {
    const slashed = archiveName.replace(/\\/g, "/");
    const directory = slashed.endsWith("/");
    const trimmed = directory ? slashed.slice(0, -1) : slashed;
    const parts = trimmed.split("/");
    if (!trimmed || slashed.startsWith("/") || /^[A-Za-z]:/.test(slashed) ||
        parts.some(part => !part || part === "." || part === "..")) {
      throw new Error("Backup contains an unsafe archive path.");
    }
    return { archiveName, parts, data, directory };
  });
}

export async function verifyBackupArchive(archiveBytes) {
  const entries = readZipEntries(Buffer.from(archiveBytes));
  if (!entries.size) throw new Error("Backup archive is empty.");
  const safeEntries = normalizedEntries(entries);
  const tempParent = path.resolve(os.tmpdir());
  const restoreRoot = await fs.mkdtemp(path.join(tempParent, TEMP_PREFIX));
  try {
    for (const entry of safeEntries) {
      const destination = path.resolve(restoreRoot, ...entry.parts);
      if (!isWithin(restoreRoot, destination)) throw new Error("Backup entry escaped its temporary restore folder.");
      if (entry.directory) {
        await fs.mkdir(destination, { recursive: true });
      } else {
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.writeFile(destination, entry.data, { flag: "wx" });
      }
    }

    let restoredFiles = 0;
    let restoredBytes = 0;
    for (const entry of safeEntries) {
      if (entry.directory) continue;
      const destination = path.resolve(restoreRoot, ...entry.parts);
      const restored = await fs.readFile(destination);
      if (!restored.equals(entry.data)) throw new Error("Restored backup file did not match its archive entry.");
      restoredFiles += 1;
      restoredBytes += restored.length;
    }
    return { archiveEntries: entries.size, restoredFiles, restoredBytes };
  } finally {
    const resolvedRoot = path.resolve(restoreRoot);
    if (path.dirname(resolvedRoot) !== tempParent || !path.basename(resolvedRoot).startsWith(TEMP_PREFIX)) {
      throw new Error("Refusing to remove a directory outside the restore drill's temporary folder.");
    }
    await fs.rm(resolvedRoot, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const archivePath = path.resolve(process.argv[2] || path.join(PROJECT_ROOT, "backups", "Abshdy_V1_prototype.zip"));
  fs.readFile(archivePath).then(async archive => {
    const result = await verifyBackupArchive(archive);
    process.stdout.write(JSON.stringify({
      archivePath,
      archiveSha256: crypto.createHash("sha256").update(archive).digest("hex"),
      ...result,
      temporaryRestoreRemoved: true
    }, null, 2) + "\n");
  }).catch(error => {
    process.stderr.write((error.message || String(error)) + "\n");
    process.exitCode = 1;
  });
}
