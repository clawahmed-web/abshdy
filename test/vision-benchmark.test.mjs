import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { inflateSync } from "node:zlib";
import { createVisionFixtures, runVisionBenchmark, scoreVisionResults } from "../scripts/benchmark-vision.mjs";

function decodeRgbPng(image) {
  let offset = 8, header = null;
  const imageData = [];
  while (offset + 12 <= image.length) {
    const length = image.readUInt32BE(offset);
    const type = image.toString("ascii", offset + 4, offset + 8);
    const start = offset + 8, end = start + length;
    assert.ok(end + 4 <= image.length);
    const data = image.subarray(start, end);
    let crc = 0xffffffff;
    for (const byte of image.subarray(offset + 4, end)) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    assert.equal((crc ^ 0xffffffff) >>> 0, image.readUInt32BE(end), type + " CRC");
    if (type === "IHDR") header = data;
    if (type === "IDAT") imageData.push(data);
    offset = end + 4;
    if (type === "IEND") break;
  }
  assert.equal(offset, image.length);
  assert.equal(header?.readUInt32BE(0), 96);
  assert.equal(header?.readUInt32BE(4), 96);
  assert.equal(header?.[8], 8);
  assert.equal(header?.[9], 2);
  const pixels = inflateSync(Buffer.concat(imageData));
  assert.equal(pixels.length, 96 * (96 * 3 + 1));
  return (x, y) => {
    const start = y * (96 * 3 + 1) + 1 + x * 3;
    return [...pixels.subarray(start, start + 3)];
  };
}

test("generates small valid PNG fixtures with known English and Arabic visual facts", () => {
  const fixtures = createVisionFixtures();
  assert.deepEqual(fixtures.map(fixture => fixture.id), [
    "center-yellow-square", "center-blue-circle-ar", "three-red-bars"
  ]);
  for (const fixture of fixtures) {
    assert.equal(fixture.mimeType, "image/png");
    assert.deepEqual([...fixture.image.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(fixture.image.length < 1024 * 1024);
    const pixel = decodeRgbPng(fixture.image);
    if (fixture.id === "center-yellow-square") assert.deepEqual(pixel(48, 48), [255, 220, 0]);
    if (fixture.id === "center-blue-circle-ar") assert.deepEqual(pixel(48, 48), [20, 90, 240]);
    if (fixture.id === "three-red-bars") assert.deepEqual(pixel(48, 48), [220, 35, 45]);
  }
});

test("scores local answers without returning model text or fixture image bytes", () => {
  const fixtures = createVisionFixtures();
  const responses = [
    { answer: "The center shows a YELLOW SQUARE.", latencyMs: 40 },
    { answer: "دائرة زرقاء.", latencyMs: 60 },
    { answer: "3", latencyMs: 80 }
  ];
  const result = scoreVisionResults(fixtures, responses);
  assert.equal(result.total, 3);
  assert.equal(result.correct, 3);
  assert.equal(result.accuracy, 1);
  assert.equal(result.coverage, 1);
  assert.equal(result.meanLatencyMs, 60);
  assert.equal(JSON.stringify(result).includes("yellow square"), false);
  assert.equal(JSON.stringify(result).includes(fixtures[0].image.toString("base64")), false);
});

test("sends generated images only to loopback Ollama and reports aggregate fixture scores", async () => {
  const fixtures = createVisionFixtures();
  const requests = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    requests.push({ path: req.url, body });
    const answer = fixtures[requests.length - 1].expected[0];
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: { content: answer } }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const report = await runVisionBenchmark({
      model: "local-vision-fixture",
      ollamaUrl: "http://127.0.0.1:" + server.address().port,
      timeoutMs: 2000
    });
    assert.equal(report.engine, "local Ollama");
    assert.equal(report.model, "local-vision-fixture");
    assert.equal(report.total, 3);
    assert.equal(report.correct, 3);
    assert.equal(report.accuracy, 1);
    assert.equal(requests.length, 3);
    for (const [index, received] of requests.entries()) {
      assert.equal(received.path, "/api/chat");
      assert.equal(received.body.stream, false);
      assert.equal(received.body.model, "local-vision-fixture");
      assert.match(received.body.messages[0].content, /visible image/i);
      assert.equal(received.body.messages[1].role, "user");
      assert.deepEqual(
        Buffer.from(received.body.messages[1].images[0], "base64").subarray(0, 8),
        fixtures[index].image.subarray(0, 8)
      );
    }
    assert.equal(JSON.stringify(report).includes(fixtures[0].expected[0]), false);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test("rejects external vision endpoints and counts failed fixture responses", async () => {
  await assert.rejects(runVisionBenchmark({ model: "fixture", ollamaUrl: "https://example.com" }), /loopback/);
  const fixtures = createVisionFixtures().slice(0, 1);
  const result = scoreVisionResults(fixtures, [{ failed: true, latencyMs: 12 }]);
  assert.equal(result.correct, 0);
  assert.equal(result.coverage, 0);
  assert.equal(result.failedRequests, 1);
  assert.equal(result.results[0].correct, false);
});
