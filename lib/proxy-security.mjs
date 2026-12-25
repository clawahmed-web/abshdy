function normalizeAddress(address) {
  let value = typeof address === "string" ? address.trim().toLowerCase() : "";
  if (value.startsWith("::ffff:")) value = value.slice(7);
  if (value.startsWith("[") && value.endsWith("]")) value = value.slice(1, -1);
  return value;
}

function isLoopbackAddress(address) {
  const value = normalizeAddress(address);
  return value === "::1" || value === "127.0.0.1" || value.startsWith("127.");
}

export function isTrustedProxyAddress(address, trustProxySetting = process.env.ABSHDY_TRUST_PROXY) {
  const setting = typeof trustProxySetting === "string" ? trustProxySetting.trim() : "";
  if (!setting || setting.toLowerCase() === "false") return false;
  if (setting.toLowerCase() === "true") return isLoopbackAddress(address);
  const remote = normalizeAddress(address);
  if (!remote) return false;
  const trusted = setting.split(",").map(normalizeAddress).filter(Boolean);
  return trusted.includes(remote);
}

export function isSecureRequest(req, trustProxySetting = process.env.ABSHDY_TRUST_PROXY) {
  if (req?.socket?.encrypted) return true;
  if (!isTrustedProxyAddress(req?.socket?.remoteAddress, trustProxySetting)) return false;
  const forwardedProto = req?.headers?.["x-forwarded-proto"];
  // Require one unambiguous value. The trusted proxy must overwrite this header.
  return typeof forwardedProto === "string" && forwardedProto.trim().toLowerCase() === "https";
}
