import { startServer } from "../server.mjs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const fixtures = [
  { name: "english-printed", text: "The book is on the shelf.", direction: "ltr", size: 64 },
  { name: "arabic-printed", text: "هذا كتاب على الرف", direction: "rtl", size: 64 },
  { name: "english-low-resolution", text: "The book is on the shelf.", direction: "ltr", size: 20 },
  { name: "arabic-low-resolution", text: "هذا كتاب على الرف", direction: "rtl", size: 20 }
];
const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-fixtures-"));
let app;
const normalize = s => s.normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/\s+/g, " ").trim();
function distance(a, b) {
  a = Array.from(a);
  b = Array.from(b);
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}
try {
  const version = execFileSync("tesseract", ["--version"], { encoding: "utf8" }).split("\n")[0];
  const langs = execFileSync("tesseract", ["--list-langs"], { encoding: "utf8" }).split(/\r?\n/);
  assert.ok(langs.includes("ara") && langs.includes("eng"), "Tesseract ara and eng language packs required");
  execFileSync(process.env.PYTHON_FOR_OCR || "python3", ["-c", [
    "import json, os, sys",
    "from PIL import Image, ImageDraw, ImageFont, features",
    "assert features.check('raqm'), 'Pillow must support RAQM for Arabic shaping'",
    "root, fixtures = sys.argv[1], json.loads(sys.argv[2])",
    "for f in fixtures:",
    "    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', f['size'])",
    "    canvas = Image.new('RGB', (1, 1), 'white')",
    "    box = ImageDraw.Draw(canvas).textbbox((0, 0), f['text'], font=font, direction=f['direction'])",
    "    margin = max(16, f['size'])",
    "    image = Image.new('RGB', (box[2]-box[0]+2*margin, box[3]-box[1]+2*margin), 'white')",
    "    ImageDraw.Draw(image).text((margin-box[0], margin-box[1]), f['text'], font=font, fill='black', direction=f['direction'])",
    "    image.save(os.path.join(root, f['name'] + '.png'), dpi=(300,300) if f['size'] >= 64 else (96,96))"
  ].join("\n"), root, JSON.stringify(fixtures)], { stdio: "inherit" });
  app = await startServer({ dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0, ocrLanguages: "ara+eng" });
  const url = "http://127.0.0.1:" + app.address.port;
  const setup = await fetch(url + "/api/auth/setup", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "OCR fixture test", password: "abshdy-test-fixtures-only" })
  });
  assert.equal(setup.status, 201);
  const cookie = setup.headers.get("set-cookie").split(";")[0];
  const results = [];
  for (const fixture of fixtures) {
    const bytes = await readFile(path.join(root, fixture.name + ".png"));
    const response = await fetch(url + "/api/ocr", {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mimeType: "image/png", data: bytes.toString("base64") })
    });
    const result = await response.json();
    assert.equal(response.status, 200, JSON.stringify(result));
    assert.equal(typeof result.text, "string");
    const expected = normalize(fixture.text);
    const actual = normalize(result.text);
    const cer = distance(expected, actual) / Array.from(expected).length;
    results.push({ name: fixture.name, expected, actual, characterErrorRate: cer });
  }
  console.log(JSON.stringify({ engine: version, results }, null, 2));
  // High-quality printed samples are regression gates; low-resolution samples are reported, not gated.
  for (const result of results.filter(r => r.name.endsWith("-printed"))) {
    assert.ok(result.characterErrorRate <= 0.30, result.name + " exceeds 30% character error rate");
  }
} finally {
  if (app?.server.listening) await new Promise(resolve => app.server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
