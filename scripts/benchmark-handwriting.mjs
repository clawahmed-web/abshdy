import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";

const execute = promisify(execFile);
export const targets = Object.freeze({ arabic: 1750, english: 1750, prescription: 1500 });
const categories = Object.keys(targets);
const splits = new Set(["train", "validation", "test"]);
const maxImage = 8 * 1024 * 1024;
const normalized = text => text.normalize("NFC").replace(/\s+/gu, " ").trim();
const words = text => text ? text.split(" ") : [];
export function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) {
      next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(a[i] !== b[j])));
    }
    row = next;
  }
  return row[b.length];
}

export async function validateManifest(root, rows, expected = targets) {
  const base = await realpath(root);
  const counts = Object.fromEntries(categories.map(c => [c, 0]));
  const hashes = new Set(), sources = new Set(), ids = new Set(), writerSplits = new Map(), documentSplits = new Map();
  const validated = [];
  for (const [i, row] of rows.entries()) {
    const fail = message => { throw new Error("Manifest row " + (i + 1) + ": " + message); };
    if (!row || typeof row !== "object" || !categories.includes(row.category) || !splits.has(row.split)) fail("invalid category or split");
    for (const key of ["id", "sourceId", "writerId", "documentId", "image", "text", "license"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) fail("missing required " + key);
    }
    if (row.category === "prescription" && row.deidentified !== true) fail("prescription requires explicit de-identification attestation");
    if (ids.has(row.id) || sources.has(row.sourceId)) fail("duplicate id or source image");
    ids.add(row.id);
    sources.add(row.sourceId);
    if (writerSplits.has(row.writerId) && writerSplits.get(row.writerId) !== row.split) fail("writer crosses dataset splits");
    writerSplits.set(row.writerId, row.split);
    if (documentSplits.has(row.documentId) && documentSplits.get(row.documentId) !== row.split) fail("document crosses dataset splits");
    documentSplits.set(row.documentId, row.split);
    if (normalized(row.text).length > 4000 || !normalized(row.text)) fail("invalid transcription length");
    if (path.isAbsolute(row.image)) fail("absolute image path");
    const candidate = await realpath(path.resolve(base, row.image));
    const relative = path.relative(base, candidate);
    if (!relative || relative.startsWith(".." + path.sep) || relative === ".." || path.isAbsolute(relative)) fail("image outside dataset");
    if (!/\.(png|jpe?g|webp|tiff?)$/i.test(candidate)) fail("unsupported image extension");
    const info = await stat(candidate);
    if (!info.isFile() || info.size < 1 || info.size > maxImage) fail("invalid image size");
    const hash = createHash("sha256").update(await readFile(candidate)).digest("hex");
    if (hashes.has(hash)) fail("duplicate image bytes across manifest");
    hashes.add(hash);
    if (row.split === "test") counts[row.category]++;
    validated.push({ category: row.category, split: row.split, imagePath: candidate, text: normalized(row.text) });
  }
  for (const c of categories) {
    if (counts[c] !== expected[c]) throw new Error("Held-out count for " + c + ": " + counts[c] + "; required " + expected[c]);
  }
  return validated;
}
function bucket() {
  return { images: 0, exact: 0, abstained: 0, errors: 0, chars: 0, charErrors: 0, words: 0, wordErrors: 0 };
}
export async function evaluate(rows, recognize) {
  const groups = Object.fromEntries([...categories, "all"].map(c => [c, bucket()]));
  for (const row of rows.filter(r => r.split === "test")) {
    let output = "", error = false;
    try {
      const result = await recognize(row.imagePath);
      if (typeof result !== "string" || result.length > 8000) throw new Error("Invalid output");
      output = normalized(result);
    } catch { error = true; }
    const ref = row.text;
    const ce = distance(Array.from(ref), Array.from(output));
    const we = distance(words(ref), words(output));
    for (const b of [groups[row.category], groups.all]) {
      b.images++;
      b.exact += Number(ref === output);
      b.abstained += Number(!output);
      b.errors += Number(error);
      b.chars += Array.from(ref).length;
      b.charErrors += ce;
      b.words += words(ref).length;
      b.wordErrors += we;
    }
  }
  return Object.fromEntries(Object.entries(groups).map(([c, b]) => [c, {
    ...b, CER: b.chars ? b.charErrors / b.chars : null,
    WER: b.words ? b.wordErrors / b.words : null,
    exactMatch: b.images ? b.exact / b.images : null,
    coverage: b.images ? (b.images - b.abstained) / b.images : null
  }]));
}
async function main() {
  const [datasetDir, manifestPath] = process.argv.slice(2);
  if (!datasetDir || !manifestPath) throw new Error("Usage: node scripts/benchmark-handwriting.mjs DATASET_DIR MANIFEST.jsonl");
  const manifest = (await readFile(manifestPath, "utf8")).split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l));
  const rows = await validateManifest(datasetDir, manifest);
  const version = (await execute("tesseract", ["--version"], { timeout: 5000 })).stdout.split("\n")[0];
  const langs = (await execute("tesseract", ["--list-langs"], { timeout: 5000 })).stdout.split(/\r?\n/);
  if (!langs.includes("ara") || !langs.includes("eng")) throw new Error("Install ara and eng Tesseract language packs first");
  const result = await evaluate(rows, async file => (await execute("tesseract", [file, "stdout", "-l", "ara+eng"], { timeout: 30000, maxBuffer: 64000 })).stdout);
  // Aggregate only; no filenames, writer identifiers, images, transcriptions, or model outputs.
  console.log(JSON.stringify({ engine: version, stage: "untrained baseline", groups: result }, null, 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error("Benchmark failed: " + error.message.split("\n")[0]); process.exitCode = 1; });
}
