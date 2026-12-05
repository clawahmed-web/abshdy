import { deflateSync } from "node:zlib";
import { pathToFileURL } from "node:url";

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434";
const MAX_FIXTURE_BYTES = 1024 * 1024;
const FIXTURES = Object.freeze([
  {
    id: "center-yellow-square",
    prompt: "What color and shape are at the center of the image? Answer with a short English phrase.",
    expected: ["yellow square"],
    pixel: (x, y) => x >= 24 && x < 72 && y >= 24 && y < 72 ? [255, 220, 0] : [18, 35, 62]
  },
  {
    id: "center-blue-circle-ar",
    prompt: "ما لون وشكل الشكل الموجود في وسط الصورة؟ أجب بعبارة قصيرة.",
    expected: ["دائرة زرقاء"],
    pixel: (x, y) => (x - 48) ** 2 + (y - 48) ** 2 <= 22 ** 2 ? [20, 90, 240] : [245, 245, 245]
  },
  {
    id: "three-red-bars",
    prompt: "How many red vertical bars are visible? Answer with a number only.",
    expected: ["3"],
    pixel: (x, y) => [24, 48, 72].some(center => Math.abs(x - center) <= 5 && y >= 25 && y <= 70)
      ? [220, 35, 45] : [240, 240, 240]
  }
]);

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(name, data) {
  const type = Buffer.from(name, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([length, type, data, checksum]);
}

function createFixturePng(pixel) {
  const width = 96, height = 96, stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * stride;
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const color = pixel(x, y);
      const offset = row + 1 + x * 3;
      raw[offset] = color[0];
      raw[offset + 1] = color[1];
      raw[offset + 2] = color[2];
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const chunks = [
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0))
  ];
  return Buffer.concat([PNG_SIGNATURE, ...chunks]);
}

export function createVisionFixtures() {
  return FIXTURES.map(({ id, prompt, expected, pixel }) => {
    const image = createFixturePng(pixel);
    if (image.length > MAX_FIXTURE_BYTES) throw new Error("Generated vision fixture exceeded its size limit.");
    return { id, prompt, expected: [...expected], mimeType: "image/png", image };
  });
}

function normalizeAnswer(value) {
  return String(value || "")
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[\u064b-\u065f\u0670]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function includesPhrase(answer, phrase) {
  const paddedAnswer = " " + normalizeAnswer(answer) + " ";
  const paddedPhrase = " " + normalizeAnswer(phrase) + " ";
  return paddedPhrase.length > 2 && paddedAnswer.includes(paddedPhrase);
}

export function scoreVisionResults(fixtures, responses) {
  if (!Array.isArray(fixtures) || !Array.isArray(responses) || fixtures.length !== responses.length) {
    throw new Error("Fixture and response counts must match.");
  }
  let correct = 0, failedRequests = 0, latencyTotal = 0;
  const results = fixtures.map((fixture, index) => {
    const response = responses[index] || {};
    const failed = response.failed === true || typeof response.answer !== "string";
    const match = !failed && fixture.expected.some(phrase => includesPhrase(response.answer, phrase));
    const latencyMs = Number.isFinite(response.latencyMs) ? Math.max(0, Math.round(response.latencyMs)) : null;
    correct += Number(match);
    failedRequests += Number(failed);
    if (latencyMs !== null) latencyTotal += latencyMs;
    return { id: fixture.id, correct: match, failed, latencyMs };
  });
  const total = fixtures.length;
  const completed = total - failedRequests;
  return {
    total,
    correct,
    accuracy: total ? correct / total : null,
    coverage: total ? completed / total : null,
    failedRequests,
    meanLatencyMs: completed ? Math.round(latencyTotal / completed) : null,
    results
  };
}

function localOllamaUrl(rawUrl) {
  let url;
  try { url = new URL(rawUrl || DEFAULT_OLLAMA_URL); }
  catch { throw new Error("OLLAMA_URL must be a valid local Ollama URL."); }
  if (url.protocol !== "http:" || !new Set(["localhost", "127.0.0.1", "[::1]"]).has(url.hostname) ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Vision benchmarks only send images to a loopback Ollama endpoint.");
  }
  return url;
}

export async function runVisionBenchmark(options = {}) {
  const model = String(options.model || "").trim();
  if (!model || model.length > 160) throw new Error("Provide an installed local vision model name.");
  const endpoint = localOllamaUrl(options.ollamaUrl || process.env.OLLAMA_URL);
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(1000, Math.min(options.timeoutMs, 180000)) : 120000;
  const fixtures = createVisionFixtures();
  const responses = [];
  for (const fixture of fixtures) {
    const started = Date.now();
    try {
      const response = await fetch(new URL("/api/chat", endpoint), {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          think: false,
          options: { temperature: 0, num_predict: 80 },
          messages: [
            { role: "system", content: "Answer only from the visible image. Do not guess hidden details." },
            { role: "user", content: fixture.prompt, images: [fixture.image.toString("base64")] }
          ]
        })
      });
      if (!response.ok) {
        await response.body?.cancel();
        responses.push({ failed: true, latencyMs: Date.now() - started });
        continue;
      }
      let payload;
      try { payload = await response.json(); }
      catch { responses.push({ failed: true, latencyMs: Date.now() - started }); continue; }
      const answer = payload?.message?.content;
      responses.push({
        answer: typeof answer === "string" && answer.length <= 8000 ? answer : "",
        latencyMs: Date.now() - started
      });
    } catch {
      responses.push({ failed: true, latencyMs: Date.now() - started });
    }
  }
  return {
    engine: "local Ollama",
    model,
    fixtureSet: "synthetic-color-shape-v1",
    ...scoreVisionResults(fixtures, responses)
  };
}

async function main() {
  const [model] = process.argv.slice(2);
  if (!model) throw new Error("Usage: node scripts/benchmark-vision.mjs MODEL_NAME");
  console.log(JSON.stringify(await runVisionBenchmark({ model }), null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error("Vision benchmark failed: " + error.message.split("\n")[0]);
    process.exitCode = 1;
  });
}
