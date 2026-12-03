import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { validateManifest, evaluate } from "./benchmark-handwriting.mjs";

const exec = promisify(execFile);
const dataset = "mahmoudsalah01/SAQR";
const compare = process.argv.includes('--compare');
const wanted = compare ? 25 : 100;
const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-saqr-pilot-"));
async function get(url) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !["datasets-server.huggingface.co", "huggingface.co", "cdn-lfs.huggingface.co", "cdn-lfs-us-1.huggingface.co"].includes(u.hostname)) throw new Error("Unexpected data source host");
  const r = await fetch(u, { signal: AbortSignal.timeout(30000), redirect: "error" });
  if (!r.ok) throw new Error("Dataset request returned " + r.status);
  return r;
}
try {
  const rows = [];
  const hashes = new Set();
  // Use the published test split only, not training data or printed reference images.
  for (let offset = 0; offset < 353 && rows.length < wanted; offset += 25) {
    const query = new URLSearchParams({ dataset, config: "default", split: "test", offset: String(offset), length: String(Math.min(25,353-offset)) });
    const result = await (await get("https://datasets-server.huggingface.co/rows?" + query)).json();
    for (const item of result.rows || []) {
      const r = item.row;
      if (!r?.hw_image?.src || !r.text?.trim() || !r.student_id || r.pair_id == null) throw new Error("Unexpected dataset schema");
      const response = await get(r.hw_image.src);
      const size = Number(response.headers.get("content-length") || 0);
      if (size > 8 * 1024 * 1024) throw new Error("Image too large");
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length || bytes.length > 8 * 1024 * 1024) throw new Error("Invalid image size");
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (hashes.has(hash)) continue;
      hashes.add(hash);
      const extension = bytes.subarray(0,8).toString("hex") === "89504e470d0a1a0a" ? "png" : bytes.subarray(0,3).toString("hex") === "ffd8ff" ? "jpg" : null;
      if (!extension) throw new Error("Unsupported image signature");
      const name = String(rows.length) + "." + extension;
      await writeFile(path.join(root,name),bytes,{flag:"wx"});
      rows.push({ id:String(r.pair_id), sourceId:"SAQR:"+r.pair_id, writerId:"SAQR:"+r.student_id, category:"arabic", split:"test", image:name, text:r.text, license:"CC-BY-4.0" });
      if (rows.length === wanted) break;
    }
  }
  const data = await validateManifest(root, rows, {arabic:wanted,english:0,prescription:0});
  const baseline = await evaluate(data, async file => (await exec("tesseract",[file,"stdout","-l","ara+eng","--psm","7"],{timeout:30000,maxBuffer:64000})).stdout);
  const reports = { tesseract: baseline.arabic };
  if (compare) {
    const modelDir = process.env.ABSHDY_TROCR_MODEL_DIR;
    if (!modelDir) throw new Error("Set ABSHDY_TROCR_MODEL_DIR to an approved downloaded snapshot");
    const manifest = path.join(root,"paths.json");
    await writeFile(manifest, JSON.stringify(data.map(row => row.imagePath)), {flag:"wx"});
    const response = await exec("python3",["scripts/trocr-line.py",manifest,modelDir], {timeout:20*60*1000,maxBuffer:4*1024*1024,env:{...process.env,HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1"}});
    const predictions = JSON.parse(response.stdout);
    if (!Array.isArray(predictions) || predictions.length !== data.length) throw new Error("Unexpected prediction count");
    const lookup = new Map(data.map((row,i)=>[row.imagePath,predictions[i]]));
    const candidate = await evaluate(data, async file => {
      const prediction = lookup.get(file);
      if (typeof prediction?.text !== "string") throw new Error("Recognition failed");
      return prediction.text;
    });
    reports.trocr = candidate.arabic;
    if (candidate.arabic.errors === wanted) throw new Error("All candidate predictions failed");
  }
  console.log(JSON.stringify({ dataset, license:"CC-BY-4.0", source:"https://huggingface.co/datasets/mahmoudsalah01/SAQR", stage:compare?"25 identical real Arabic line samples, exploratory comparison only":"100 real Arabic handwritten line pilot, not training or final 5000 benchmark", metrics:reports },null,2));
} finally {
  await rm(root,{recursive:true,force:true});
}
