import test from "node:test";
import assert from "node:assert/strict";
import { parseWorkerServerUrl } from "../lib/worker-server-url.mjs";

test("accepts loopback HTTP and HTTPS worker server origins", () => {
  for (const value of [
    "http://localhost:8787",
    "http://127.0.0.1:8787",
    "http://[::1]:8787",
    "https://localhost:8443"
  ]) {
    assert.equal(parseWorkerServerUrl(value).origin, value);
  }
});

test("requires HTTPS for every non-loopback worker server", () => {
  assert.throws(() => parseWorkerServerUrl("http://example.com"), /require HTTPS/);
  assert.throws(() => parseWorkerServerUrl("http://192.168.1.20:8787"), /require HTTPS/);
  assert.equal(parseWorkerServerUrl("https://example.com").protocol, "https:");
});

test("rejects unsupported schemes, embedded credentials, and ambiguous origins", () => {
  for (const value of [
    "ftp://example.com",
    "file:///tmp/abshdy",
    "https://user:secret@example.com",
    "https://example.com/path",
    "https://example.com/?x=1",
    "https://example.com/#fragment",
    "not a URL"
  ]) {
    assert.throws(() => parseWorkerServerUrl(value), undefined, value);
  }
});
