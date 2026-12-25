import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECRET_PATTERNS = [
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(?<![A-Za-z0-9_-])(?:api[_-]?key|password|secret|token)\s*["']?\s*[:=]\s*(?:"([^"\r\n]{12,})"|'([^'\r\n]{12,})'|([A-Za-z0-9/+_.=-]{32,})(?=\s|;|,|$))/i
];

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let value = n;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  CRC_TABLE[n] = value >>> 0;
}

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function excludedPath(relativePath, isDirectory) {
  const normalized = relativePath.replace(/\\/g, "/");
  const parts = normalized.split("/");
  const lowerParts = parts.map(part => part.toLowerCase());
  const name = lowerParts.at(-1) || "";
  const excludedDirectories = new Set([
    ".git", "node_modules", "data", "models", "dist", "target", "releases", ".gradle",
    "build", "outputs", ".cache", "__pycache__"
  ]);
  if (lowerParts.some(part => excludedDirectories.has(part))) return true;
  if (lowerParts.join("/") === "android/local.properties") return true;
  if (name === ".env" || (name.startsWith(".env.") && name !== ".env.example") ||
      /^(?:credentials?|secrets?)(?:\..+)?$/i.test(name)) return true;
  if (/\.(?:pem|key|p12|pfx|keystore|jks|apk|aab|tmp|log|gguf|onnx|pt|pth|safetensors|sqlite|sqlite3|db)$/i.test(name)) return true;
  if (isDirectory && name.startsWith(".")) return ![".github"].includes(name);
  return false;
}

export async function collectPackageFiles(root) {
  const resolvedRoot = path.resolve(root);
  const files = [];
  async function walk(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const absolute = path.join(directory, entry.name);
      const relative = path.relative(resolvedRoot, absolute);
      if (excludedPath(relative, entry.isDirectory())) continue;
      if (entry.isDirectory()) await walk(absolute);
      else if (entry.isFile()) files.push({ absolute, name: relative.replace(/\\/g, "/") });
    }
  }
  await walk(resolvedRoot);
  return files.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

export function findPotentialSecret(text) {
  const value = String(text);
  for (const pattern of SECRET_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(value);
    if (!match) continue;
    const candidate = match[1] || match[2] || match[3] || match[0];
    if (/(?:^|[._\\s/:-])(?:test|example|demo|dummy|placeholder|wrong|replace[-_ ]?me|your)(?:[._\\s/:-]|$)/i.test(candidate)) continue;
    return true;
  }
  return false;
}

function isLikelyText(bytes) {
  if (bytes.includes(0)) return false;
  const text = bytes.toString("utf8");
  return Buffer.from(text, "utf8").equals(bytes);
}

function runNode(root, args) {
  const result = spawnSync(process.execPath, args, {
    cwd: root, encoding: "utf8", windowsHide: true, timeout: 120000, maxBuffer: 4 * 1024 * 1024
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || "A package check failed.").trim());
  return result.stdout || "";
}

function parseTestSummary(output) {
  const read = label => {
    const match = output.match(new RegExp("^# " + label + " (\\d+)$", "m"));
    return match ? Number(match[1]) : null;
  };
  const summary = { tests: read("tests"), passed: read("pass"), failed: read("fail") };
  if (summary.tests === null || summary.passed === null || summary.failed === null || summary.failed !== 0) {
    throw new Error("Could not verify the complete Node test summary.");
  }
  return summary;
}

function secretPaths(relativePath) {
  const name = path.basename(relativePath).toLowerCase();
  if (name === ".env" || (name.startsWith(".env.") && name !== ".env.example") ||
      /^(?:credentials?|secrets?)(?:\..+)?$/i.test(name)) return true;
  return /\.(?:pem|key|p12|pfx|keystore|jks)$/i.test(name);
}

async function readSourceFiles(files) {
  const read = [];
  for (const file of files) {
    const data = await fs.readFile(file.absolute);
    if (path.extname(file.name).toLowerCase() !== ".zip" && isLikelyText(data) &&
        findPotentialSecret(data.toString("utf8"))) {
      throw new Error("Possible secret found in " + file.name + ". Remove it or replace it with a placeholder before packaging.");
    }
    read.push({ name: file.name, data });
  }
  return read;
}

export function createZipArchive(entries) {
  if (entries.length > 65535) throw new Error("This simple ZIP writer does not support more than 65,535 files.");
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name.replace(/\\/g, "/"), "utf8");
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    const compressed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    if (name.length > 65535 || data.length > 0xffffffff || compressed.length > 0xffffffff || offset > 0xffffffff) {
      throw new Error("A package entry exceeds the supported ZIP size.");
    }
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    name.copy(local, 30);
    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x0314, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x0021, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE((0o100644 * 0x10000) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    centralParts.push(central);
    offset += local.length + compressed.length;
  }
  const centralBytes = Buffer.concat(centralParts);
  if (offset > 0xffffffff || centralBytes.length > 0xffffffff) throw new Error("ZIP64 packages are not supported.");
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralBytes, end]);
}

export function listZipEntryNames(zip) {
  let endOffset = -1;
  const minimum = Math.max(0, zip.length - 65557);
  for (let offset = zip.length - 22; offset >= minimum; offset -= 1) {
    if (zip.readUInt32LE(offset) === 0x06054b50) { endOffset = offset; break; }
  }
  if (endOffset < 0) throw new Error("ZIP end record is missing.");
  const count = zip.readUInt16LE(endOffset + 10);
  let cursor = zip.readUInt32LE(endOffset + 16);
  const names = [];
  for (let i = 0; i < count; i += 1) {
    if (zip.readUInt32LE(cursor) !== 0x02014b50) throw new Error("ZIP central directory is invalid.");
    const nameLength = zip.readUInt16LE(cursor + 28);
    const extraLength = zip.readUInt16LE(cursor + 30);
    const commentLength = zip.readUInt16LE(cursor + 32);
    names.push(zip.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8"));
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return names;
}

export function readZipEntries(zip) {
  const minimum = Math.max(0, zip.length - 65557);
  let endOffset = -1;
  for (let offset = zip.length - 22; offset >= minimum; offset -= 1) {
    if (zip.readUInt32LE(offset) === 0x06054b50) { endOffset = offset; break; }
  }
  if (endOffset < 0) throw new Error("ZIP end record is missing.");
  const count = zip.readUInt16LE(endOffset + 10);
  let cursor = zip.readUInt32LE(endOffset + 16);
  const entries = new Map();
  for (let index = 0; index < count; index += 1) {
    if (zip.readUInt32LE(cursor) !== 0x02014b50) throw new Error("ZIP central directory is invalid.");
    const method = zip.readUInt16LE(cursor + 10);
    const expectedCrc = zip.readUInt32LE(cursor + 16);
    const compressedSize = zip.readUInt32LE(cursor + 20);
    const uncompressedSize = zip.readUInt32LE(cursor + 24);
    const nameLength = zip.readUInt16LE(cursor + 28);
    const extraLength = zip.readUInt16LE(cursor + 30);
    const commentLength = zip.readUInt16LE(cursor + 32);
    const localOffset = zip.readUInt32LE(cursor + 42);
    const name = zip.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8");
    if (entries.has(name) || zip.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("ZIP entry is invalid.");
    const localNameLength = zip.readUInt16LE(localOffset + 26);
    const localExtraLength = zip.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = zip.subarray(dataOffset, dataOffset + compressedSize);
    const data = method === 8 ? inflateRawSync(compressed) : method === 0 ? Buffer.from(compressed) : null;
    if (!data || data.length !== uncompressedSize || crc32(data) !== expectedCrc) {
      throw new Error("ZIP entry checksum or size is invalid.");
    }
    entries.set(name, data);
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function manifestFor(entries, checks, createdAt, checkpoint) {
  return {
    version: "120.0.0",
    checkpoint,
    createdAt,
    files: entries.map(entry => ({
      path: entry.name,
      size: entry.data.length,
      sha256: crypto.createHash("sha256").update(entry.data).digest("hex")
    })),
    verification: checks
  };
}

function isInside(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

export async function buildPackage(options = {}) {
  const root = path.resolve(options.root || PROJECT_ROOT);
  const outputDir = path.resolve(options.outputDir || path.join(root, "..", "deliverables"));
  if (isInside(root, outputDir)) throw new Error("Choose an output folder outside the project source.");
  const patchFiles = await fs.readdir(path.join(root, "patches"));
  const recordedPatches = patchFiles.map(name => name.match(/^PATCH-(\d{3})\.md$/i))
    .filter(Boolean).map(match => Number(match[1]));
  const checkpoint = Number(options.checkpoint ?? Math.max(0, ...recordedPatches));
  if (!Number.isInteger(checkpoint) || checkpoint < 1 || checkpoint > 120) {
    throw new Error("Checkpoint number must be between 1 and 120.");
  }

  const testOutput = runNode(root, ["--test", "test/server.test.mjs"]);
  const testSummary = parseTestSummary(testOutput);
  const syntaxFiles = [
    "server.mjs", "web/app.js", "web/service-worker.js",
    "workers/enroll.mjs", "workers/ollama-worker.mjs", "scripts/package.mjs", "scripts/restore-drill.mjs"
  ];
  for (const file of syntaxFiles) runNode(root, ["--check", file]);
  const checks = { command: "node --test test/server.test.mjs", ...testSummary, syntaxChecks: syntaxFiles };
  const testReport = [
    "# Automated package checks",
    "",
    "Created: " + new Date().toISOString(),
    "",
    "- Tests: " + checks.passed + "/" + checks.tests + " passed; " + checks.failed + " failed.",
    "- JavaScript syntax checks passed for: " + syntaxFiles.join(", ") + ".",
    "- This report records local checks; it does not verify Android builds, real model inference, or browser visual QA."
  ].join("\n") + "\n";

  const files = await collectPackageFiles(root);
  const entries = await readSourceFiles(files);
  entries.push({ name: "PACKAGE_TEST_RESULTS.md", data: Buffer.from(testReport) });
  const manifest = manifestFor(entries, checks, new Date().toISOString(), checkpoint);
  entries.push({ name: "PACKAGE_MANIFEST.json", data: Buffer.from(JSON.stringify(manifest, null, 2) + "\n") });
  const archive = createZipArchive(entries);
  const extracted = readZipEntries(archive);
  const embeddedManifest = JSON.parse(extracted.get("PACKAGE_MANIFEST.json")?.toString("utf8") || "null");
  const manifestFiles = embeddedManifest?.files;
  const verified = Array.isArray(manifestFiles) && manifestFiles.length === entries.length - 1 &&
    manifestFiles.every(file => {
      const data = extracted.get(file.path);
      return data && data.length === file.size && crypto.createHash("sha256").update(data).digest("hex") === file.sha256;
    });
  const names = [...extracted.keys()];
  if (!verified || names.length !== entries.length || !names.includes("backups/Abshdy_V1_prototype.zip") ||
      !names.includes("PACKAGE_TEST_RESULTS.md") || names.includes("data/store.json") || names.some(name => secretPaths(name))) {
    throw new Error("Package validation failed. No archive was written.");
  }

  await fs.mkdir(outputDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.]/g, "");
  const fileName = "Abshdy_V120-checkpoint-" + String(checkpoint).padStart(3, "0") + "_" + stamp + ".zip";
  const archivePath = path.join(outputDir, fileName);
  const digest = crypto.createHash("sha256").update(archive).digest("hex");
  const sidecarPath = archivePath + ".sha256";
  await fs.writeFile(archivePath, archive, { flag: "wx" });
  await fs.writeFile(sidecarPath, digest + "  " + fileName + "\n", { flag: "wx" });
  return { archivePath, sidecarPath, digest, checkpoint, fileCount: entries.length, checks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildPackage({ outputDir: process.argv[2] || undefined }).then(result => {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  }).catch(error => {
    process.stderr.write((error.message || String(error)) + "\n");
    process.exitCode = 1;
  });
}
