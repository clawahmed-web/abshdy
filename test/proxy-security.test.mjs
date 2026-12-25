import test from "node:test";
import assert from "node:assert/strict";
import { isSecureRequest, isTrustedProxyAddress } from "../lib/proxy-security.mjs";

const request = (remoteAddress, forwardedProto, encrypted = false) => ({
  socket: { remoteAddress, encrypted },
  headers: { "x-forwarded-proto": forwardedProto }
});

test("encrypted transport is secure without proxy headers", () => {
  assert.equal(isSecureRequest(request("203.0.113.9", undefined, true), ""), true);
});

test("proxy trust boolean is limited to loopback peers", () => {
  assert.equal(isTrustedProxyAddress("127.0.0.1", "true"), true);
  assert.equal(isTrustedProxyAddress("::ffff:127.0.0.1", "true"), true);
  assert.equal(isTrustedProxyAddress("::1", "true"), true);
  assert.equal(isTrustedProxyAddress("10.0.0.8", "true"), false);
  assert.equal(isSecureRequest(request("10.0.0.8", "https"), "true"), false);
  assert.equal(isSecureRequest(request("127.0.0.1", "https"), "true"), true);
});

test("explicit proxy allowlist trusts only exact configured addresses", () => {
  const trusted = "10.0.0.8, 10.0.0.9";
  assert.equal(isSecureRequest(request("10.0.0.8", "https"), trusted), true);
  assert.equal(isSecureRequest(request("10.0.0.9", "https"), trusted), true);
  assert.equal(isSecureRequest(request("10.0.0.10", "https"), trusted), false);
  assert.equal(isSecureRequest(request("10.0.0.8", "http"), trusted), false);
});

test("forwarded protocol must be a single exact HTTPS value", () => {
  for (const value of ["http", "https,http", "http,https", "HTTPS, http", "", undefined]) {
    assert.equal(isSecureRequest(request("127.0.0.1", value), "true"), false, String(value));
  }
  assert.equal(isSecureRequest(request("127.0.0.1", " HTTPS "), "true"), true);
});

test("missing proxy identity and disabled trust fail closed", () => {
  assert.equal(isSecureRequest(request(undefined, "https"), "true"), false);
  assert.equal(isSecureRequest(request("127.0.0.1", "https"), "false"), false);
  assert.equal(isSecureRequest(request("127.0.0.1", "https"), ""), false);
});
