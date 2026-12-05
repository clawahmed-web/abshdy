import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { startServer } from "../server.mjs";

function makePdf() {
  const pages = ["Abshdy PDF page one", "Abshdy PDF page two"];
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>"];
  for (let index = 0; index < pages.length; index++) {
    const pageObject = 3 + index * 2;
    const contentObject = pageObject + 1;
    const text = "BT /F1 18 Tf 24 90 Td (" + pages[index] + ") Tj ET";
    objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 120] /Resources << /Font << /F1 7 0 R >> >> /Contents " + contentObject + " 0 R >>");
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

const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-ocr-pdf-verify-"));
let app;
try {
  app = await startServer({ dataDir: path.join(root, "data"), host: "127.0.0.1", port: 0, ocrLanguages: "eng" });
  const base = "http://127.0.0.1:" + app.address.port;
  const setup = await fetch(base + "/api/auth/setup", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "OCR verification", password: "local-pdf-verification-only" })
  });
  if (setup.status !== 201) throw new Error("Could not initialize the local OCR verification server.");
  const cookie = setup.headers.get("set-cookie").split(";")[0];
  const response = await fetch(base + "/api/ocr/pdf", {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ mimeType: "application/pdf", data: makePdf().toString("base64"), pageLimit: 10 })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Local PDF OCR returned HTTP " + response.status);
  const texts = result.pages.map(page => String(page.text || "").toLowerCase());
  if (result.pageCount !== 2 || texts.length !== 2 || !texts[0].includes("page one") || !texts[1].includes("page two")) {
    throw new Error("PDF OCR did not recognize the expected text on both pages: " + JSON.stringify(texts));
  }
  console.log(JSON.stringify({ pageCount: result.pageCount, engine: result.pages[0].engine, recognizedPages: 2, texts: result.pages.map(page => page.text) }, null, 2));
} finally {
  if (app?.server.listening) await new Promise(resolve => app.server.close(resolve));
  await rm(root, { recursive: true, force: true });
}
