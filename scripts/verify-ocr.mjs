import { startServer } from "../server.mjs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { normalizeOcrText, scorePrintedFixture, summarizePrintedResults } from "../lib/printed-ocr-metrics.mjs";

const fixtures = [
  { name: "english-printed", text: "The book is on the shelf.", direction: "ltr", size: 64, quality: "printed" },
  { name: "arabic-printed", text: "هذا كتاب على الرف", direction: "rtl", size: 64, quality: "printed" },
  { name: "english-low-resolution", text: "The book is on the shelf.", direction: "ltr", size: 20, quality: "low-resolution" },
  { name: "arabic-low-resolution", text: "هذا كتاب على الرف", direction: "rtl", size: 20, quality: "low-resolution" }
];
const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-fixtures-"));
let app;
try {
  const renderer = path.join(path.dirname(fileURLToPath(import.meta.url)), "render-ocr-fixtures.ps1");
  if (process.platform === "win32") {
    execFileSync(process.env.POWERSHELL_FOR_OCR || "powershell.exe", [
      "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "RemoteSigned", "-File", renderer, "-OutputDirectory", root
    ], { stdio: "inherit", windowsHide: true });
  } else {
    execFileSync(process.env.PYTHON_FOR_OCR || "python3", ["-c", [
      "import json, os, sys",
      "from PIL import Image, ImageDraw, ImageFont, features",
      "assert features.check('raqm'), 'Pillow must support RAQM for Arabic shaping'",
      "root, fixtures = sys.argv[1], json.loads(sys.argv[2])",
      "candidates = [os.environ.get('ABSHDY_OCR_FONT'), '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf', '/Library/Fonts/Arial Unicode.ttf']",
      "font_path = next((p for p in candidates if p and os.path.isfile(p)), None)",
      "if not font_path: raise SystemExit('No Arabic-capable font found; set ABSHDY_OCR_FONT')",
      "for f in fixtures:",
      "    font = ImageFont.truetype(font_path, f['size'])",
      "    canvas = Image.new('RGB', (1, 1), 'white')",
      "    box = ImageDraw.Draw(canvas).textbbox((0, 0), f['text'], font=font, direction=f['direction'])",
      "    margin = max(16, f['size'])",
      "    image = Image.new('RGB', (box[2]-box[0]+2*margin, box[3]-box[1]+2*margin), 'white')",
      "    ImageDraw.Draw(image).text((margin-box[0], margin-box[1]), f['text'], font=font, fill='black', direction=f['direction'])",
      "    image.save(os.path.join(root, f['name'] + '.png'), dpi=(300,300) if f['size'] >= 64 else (96,96))"
    ].join("\n"), root, JSON.stringify(fixtures)], { stdio: "inherit" });
  }
  const tesseract = process.env.TESSERACT_CMD || "tesseract";
  let version, langs;
  try {
    version = execFileSync(tesseract, ["--version"], { encoding: "utf8" }).split("\n")[0];
    langs = execFileSync(tesseract, ["--list-langs"], { encoding: "utf8" }).split(/\r?\n/);
  } catch {
    throw new Error("Tesseract is required; install it with ara and eng language data, or set TESSERACT_CMD.");
  }
  assert.ok(langs.includes("ara") && langs.includes("eng"), "Tesseract ara and eng language packs required");
  app = await startServer({ dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0, ocrLanguages: "ara+eng", tesseractCommand: tesseract });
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
    const started = performance.now();
    let actual = "", failed = false, failure = null;
    try {
      const response = await fetch(url + "/api/ocr", {
        method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ mimeType: "image/png", data: bytes.toString("base64") }),
        signal: AbortSignal.timeout(35000)
      });
      const result = await response.json();
      if (!response.ok || typeof result.text !== "string") {
        failed = true;
        failure = "http_" + response.status;
      } else actual = result.text;
    } catch {
      failed = true;
      failure = "request_failed";
    }
    const score = scorePrintedFixture(fixture, actual, { failed, latencyMs: performance.now() - started });
    results.push({ ...score, ...(failure ? { failure } : {}), expected: normalizeOcrText(fixture.text), actual: normalizeOcrText(actual) });
  }
  const summary = summarizePrintedResults(results);
  console.log(JSON.stringify({ engine: version, languages: "ara+eng", fixtureSet: "four synthetic printed English/Arabic samples; not a general accuracy claim", summary, results }, null, 2));
  assert.ok(summary.printed.passesGate, "Printed OCR exceeded the 30% CER gate or an OCR request failed.");
} finally {
  if (app?.server.listening) await new Promise(resolve => app.server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
