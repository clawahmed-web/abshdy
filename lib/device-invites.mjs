import crypto from "node:crypto";

export const DEVICE_INVITE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function hashDeviceInvite(token) {
  if (typeof token !== "string" || !DEVICE_INVITE_PATTERN.test(token)) return null;
  return crypto.createHash("sha256").update(token).digest("hex");
}

function hashMatches(storedHash, suppliedHash) {
  if (typeof storedHash !== "string" || !/^[a-f0-9]{64}$/i.test(storedHash) || !suppliedHash) return false;
  const expected = Buffer.from(storedHash, "hex");
  const candidate = Buffer.from(suppliedHash, "hex");
  return expected.length === candidate.length && crypto.timingSafeEqual(expected, candidate);
}

// Synchronous claim: callers must do this before the first await so parallel
// requests in the same process cannot both consume one invitation.
export function consumeDeviceInvite(invites, token, now = Date.now()) {
  if (!Array.isArray(invites) || !Number.isFinite(now)) return null;
  const suppliedHash = hashDeviceInvite(token);
  if (!suppliedHash) return null;
  const invite = invites.find(item =>
    hashMatches(item?.tokenHash, suppliedHash) &&
    Number.isFinite(item.expiresAt) && item.expiresAt > now &&
    item.usedAt == null && item.revokedAt == null
  );
  if (!invite) return null;
  invite.usedAt = now;
  return invite;
}

export function revokeDeviceInvite(invites, token, now = Date.now()) {
  if (!Array.isArray(invites) || !Number.isFinite(now)) return null;
  const suppliedHash = hashDeviceInvite(token);
  if (!suppliedHash) return null;
  const invite = invites.find(item =>
    hashMatches(item?.tokenHash, suppliedHash) &&
    Number.isFinite(item.expiresAt) && item.expiresAt > now &&
    item.usedAt == null && item.revokedAt == null
  );
  if (!invite) return null;
  invite.revokedAt = now;
  return invite;
}
