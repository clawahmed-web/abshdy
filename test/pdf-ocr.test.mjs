import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFile, access, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { startServer } from "../server.mjs";

const ownerPassword = "local-pdf-ocr-test-only";

function makePdf(pageCount) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [" + Array.from({ length: pageCount }, (_, index) => (3 + index * 2) + " 0 R").join(" ") + "] /Count " + pageCount + " >>"
  ];
  for (let index = 0; index < pageCount; index++) {
    const pageObject = 3 + index * 2;
    const contentObject = pageObject + 1;
    const text = "BT /F1 18 Tf 24 90 Td (Page " + (index + 1) + " OCR test) Tj ET";
    objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 120] /Resources << /Font << /F1 " + (pageCount * 2 + 3) + " 0 R >> >> /Contents " + contentObject + " 0 R >>");
    objects.push("<< /Length " + Buffer.byteLength(text, "ascii") + " >>\nstream\n" + text + "\nendstream");
  }
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const xrefOffset = Buffer.byteLength(pdf, "ascii");
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF\n";
  return Buffer.from(pdf, "ascii");
}

test("extracts PDF pages sequentially, enforces page limits, and removes temporary files", async t => {
  if (spawnSync("pdfinfo", ["-v"], { windowsHide: true, encoding: "utf8" }).error ||
      spawnSync("pdftoppm", ["-v"], { windowsHide: true, encoding: "utf8" }).error) {
    t.skip("Local Poppler tools are not installed.");
    return;
  }
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-pdf-ocr-test-"));
  const temporaryBefore = new Set((await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-pdf-")));
  const dataDir = path.join(root, "data");
  const receiptPath = path.join(root, "ocr-inputs.txt");
  const mockCommand = path.join(root, "mock-tesseract.mjs");
  await writeFile(mockCommand, [
    'import { appendFile, readFile } from "node:fs/promises";',
    'const [receipt, input, output, languageFlag, languages] = process.argv.slice(2);',
    'const bytes = await readFile(input);',
    'if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") process.exit(2);',
    'if (output !== "-" || languageFlag !== "-l" || languages !== "ara+eng") process.exit(3);',
    'await appendFile(receipt, input + "\\n");',
    'process.stdout.write("recognized PDF page");'
  ].join("\n"), { mode: 0o600 });
  const app = await startServer({
    dataDir, host: "127.0.0.1", port: 0, tesseractCommand: process.execPath,
    tesseractArgs: [mockCommand, receiptPath]
  });
  const base = "http://127.0.0.1:" + app.address.port;
  try {
    const setup = await fetch(base + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "PDF OCR owner", password: ownerPassword })
    });
    assert.equal(setup.status, 201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const pdf = makePdf(2);
    const request = async (bytes, pageLimit) => {
      const response = await fetch(base + "/api/ocr/pdf", {
        method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ mimeType: "application/pdf", data: bytes.toString("base64"), ...(pageLimit === undefined ? {} : { pageLimit }) })
      });
      return { response, body: await response.json() };
    };

    const unauthorized = await fetch(base + "/api/ocr/pdf", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mimeType: "application/pdf", data: pdf.toString("base64") })
    });
    assert.equal(unauthorized.status, 401);

    const invalidLimit = await request(pdf, 11);
    assert.equal(invalidLimit.response.status, 400);
    const wrongSignature = await request(Buffer.from("not a PDF"), 10);
    assert.equal(wrongSignature.response.status, 400);

    const tooManyPages = await request(makePdf(11), 10);
    assert.equal(tooManyPages.response.status, 413);
    assert.match(tooManyPages.body.error, /page limit/i);
    await assert.rejects(access(receiptPath));

    const result = await request(pdf, 2);
    assert.equal(result.response.status, 200);
    assert.equal(result.response.headers.get("cache-control"), "no-store");
    assert.deepEqual(result.body.pages.map(page => [page.page, page.text, page.engine]), [
      [1, "recognized PDF page", "tesseract"],
      [2, "recognized PDF page", "tesseract"]
    ]);
    assert.equal(result.body.pageCount, 2);
    assert.equal(result.body.requiresReview, true);
    const temporaryInputs = (await readFile(receiptPath, "utf8")).trim().split("\n");
    assert.equal(temporaryInputs.length, 2);
    for (const temporaryInput of temporaryInputs) await assert.rejects(access(temporaryInput));
    assert.equal((await readFile(path.join(dataDir, "store.json"), "utf8")).includes(pdf.toString("base64")), false);
    const temporaryAfter = (await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-pdf-"));
    assert.deepEqual(temporaryAfter.filter(name => !temporaryBefore.has(name)), []);
  } finally {
    if (app.server.listening) await new Promise(resolve => app.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});

test("reports missing local PDF tools and cleans the staged source file", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-pdf-ocr-missing-test-"));
  const app = await startServer({
    dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0,
    pdfInfoCommand: path.join(root, "pdfinfo-not-installed.exe")
  });
  const base = "http://127.0.0.1:" + app.address.port;
  const temporaryBefore = new Set((await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-pdf-")));
  try {
    const setup = await fetch(base + "/api/auth/setup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "PDF OCR missing tool", password: ownerPassword })
    });
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const response = await fetch(base + "/api/ocr/pdf", {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ mimeType: "application/pdf", data: Buffer.from("%PDF-1.4", "ascii").toString("base64") })
    });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /local Poppler tools/i);
    const temporaryAfter = (await readdir(os.tmpdir())).filter(name => name.startsWith("abshdy-ocr-pdf-"));
    assert.deepEqual(temporaryAfter.filter(name => !temporaryBefore.has(name)), []);
  } finally {
    if (app.server.listening) await new Promise(resolve => app.server.close(resolve));
    await rm(root, { recursive: true, force: true });
  }
});
