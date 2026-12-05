import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePdfPayload } from "../lib/pdf-validation.mjs";

test("accepts canonical PDF bytes within the configured limit", () => {
  const bytes = Buffer.from("%PDF-1.4\n", "ascii");
  assert.deepEqual(validatePdfPayload({ mimeType: "application/pdf", data: bytes.toString("base64") }), { bytes });
});

test("rejects wrong MIME, invalid base64, wrong signatures, and files over the limit", () => {
  const bytes = Buffer.from("%PDF-1.4\n", "ascii");
  assert.equal(validatePdfPayload({ mimeType: "image/png", data: bytes.toString("base64") }).status, 415);
  assert.equal(validatePdfPayload({ mimeType: "application/pdf", data: "%%%" }).status, 400);
  assert.equal(validatePdfPayload({ mimeType: "application/pdf", data: Buffer.from("not pdf").toString("base64") }).status, 400);
  const oversized = Buffer.from("%PDF-1.4", "ascii");
  assert.equal(validatePdfPayload({ mimeType: "application/pdf", data: oversized.toString("base64") }, 7).status, 413);
});
