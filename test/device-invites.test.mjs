import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { consumeDeviceInvite, hashDeviceInvite, revokeDeviceInvite } from "../lib/device-invites.mjs";

function fixture(expiresAt = 200) {
  const token = crypto.randomBytes(32).toString("base64url");
  return { token, invites: [{ tokenHash: hashDeviceInvite(token), createdAt: 1, expiresAt, usedAt: null, revokedAt: null }] };
}

test("device invite is stored only as a hash and consumed exactly once", () => {
  const { token, invites } = fixture();
  assert.equal(invites[0].tokenHash, hashDeviceInvite(token));
  assert.equal(JSON.stringify(invites).includes(token), false);
  assert.equal(consumeDeviceInvite(invites, token, 100), invites[0]);
  assert.equal(invites[0].usedAt, 100);
  assert.equal(consumeDeviceInvite(invites, token, 101), null);
});

test("concurrent synchronous claims allow only one winner", async () => {
  const { token, invites } = fixture();
  const claims = await Promise.all(Array.from({ length: 32 }, async () => consumeDeviceInvite(invites, token, 100)));
  assert.equal(claims.filter(Boolean).length, 1);
  assert.equal(invites[0].usedAt, 100);
});

test("expired, malformed, and revoked invitations fail closed", () => {
  const expired = fixture(100);
  assert.equal(consumeDeviceInvite(expired.invites, expired.token, 100), null);
  assert.equal(consumeDeviceInvite(expired.invites, "bad-token", 1), null);
  const revoked = fixture();
  assert.equal(revokeDeviceInvite(revoked.invites, revoked.token, 100), revoked.invites[0]);
  assert.equal(revoked.invites[0].revokedAt, 100);
  assert.equal(consumeDeviceInvite(revoked.invites, revoked.token, 101), null);
  assert.equal(revokeDeviceInvite(revoked.invites, revoked.token, 101), null);
});

test("used invitations cannot be revoked and invalid records are ignored", () => {
  const used = fixture();
  used.invites[0].usedAt = 50;
  assert.equal(revokeDeviceInvite(used.invites, used.token, 100), null);
  const malformed = [{ tokenHash: "not-a-hash", expiresAt: 500 }];
  assert.equal(consumeDeviceInvite(malformed, used.token, 100), null);
});
test("zero-valued timestamps still represent consumed or revoked invitations", () => {
  const used = fixture();
  used.invites[0].usedAt = 0;
  assert.equal(consumeDeviceInvite(used.invites, used.token, 100), null);
  const revoked = fixture();
  revoked.invites[0].revokedAt = 0;
  assert.equal(consumeDeviceInvite(revoked.invites, revoked.token, 100), null);
});
test("zero-valued used timestamp prevents revocation", () => {
  const used = fixture();
  used.invites[0].usedAt = 0;
  assert.equal(revokeDeviceInvite(used.invites, used.token, 100), null);
});

test("zero-valued revoked timestamp prevents a second revocation", () => {
  const revoked = fixture();
  revoked.invites[0].revokedAt = 0;
  assert.equal(revokeDeviceInvite(revoked.invites, revoked.token, 100), null);
});
