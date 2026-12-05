import { test } from "node:test";
import assert from "node:assert/strict";
import { validateImagePayload } from "../lib/image-validation.mjs";

test("accepts the declared JPEG, PNG, and WebP signatures", () => {
  const fixtures = [
    ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x01])],
    ["image/png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])],
    ["image/webp", Buffer.from("RIFF\0\0\0\0WEBP", "ascii")]
  ];
  for (const [mimeType, bytes] of fixtures) {
    const result = validateImagePayload({ mimeType, data: bytes.toString("base64") });
    assert.equal(result.mimeType, mimeType);
    assert.deepEqual(result.bytes, bytes);
  }
});

test("rejects unsupported MIME and bytes that disagree with the declared format", () => {
  assert.equal(validateImagePayload({ mimeType: "image/gif", data: "R0lGODlh" }).status, 415);
  const mismatched = validateImagePayload({ mimeType: "image/png", data: Buffer.from("GIF89a").toString("base64") });
  assert.equal(mismatched.status, 400);
  assert.match(mismatched.error, /does not match/);
});

test("rejects malformed, whitespace, URL-safe, and data-URL base64", () => {
  const standard = Buffer.from([0xff, 0xd8, 0xff]);
  const good = standard.toString("base64");
  for (const data of ["%%%", " " + good, good.replaceAll("/", "_"), "data:image/jpeg;base64," + good]) {
    assert.equal(validateImagePayload({ mimeType: "image/jpeg", data }).status, 400);
  }
});

test("accepts standard base64 with or without optional trailing padding", () => {
  const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const data = bytes.toString("base64");
  assert.equal(validateImagePayload({ mimeType: "image/png", data }).status, undefined);
  assert.equal(validateImagePayload({ mimeType: "image/png", data: data.replace(/=+$/, "") }).status, undefined);
});

test("enforces the caller-supplied exact byte limit", () => {
  const exact = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  assert.equal(validateImagePayload({ mimeType: "image/jpeg", data: exact.toString("base64") }, exact.length).bytes.length, exact.length);
  assert.equal(validateImagePayload({ mimeType: "image/jpeg", data: exact.toString("base64") }, exact.length - 1).status, 413);
});

test("rejects absent image bytes and short signatures", () => {
  assert.equal(validateImagePayload({ mimeType: "image/jpeg", data: "" }).status, 400);
  assert.equal(validateImagePayload({ mimeType: "image/jpeg", data: Buffer.from([0xff, 0xd8]).toString("base64") }).status, 400);
});
