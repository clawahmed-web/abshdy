export const DEFAULT_MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function matchesImageSignature(bytes, mimeType) {
  if (mimeType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  return false;
}

export function validateImagePayload(payload, maxBytes = DEFAULT_MAX_IMAGE_BYTES) {
  const mimeType = typeof payload?.mimeType === "string" ? payload.mimeType : "";
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return { status: 415, error: "Use a JPEG, PNG, or WebP image." };
  }
  const encoded = typeof payload?.data === "string" ? payload.data : "";
  const maxMegabytes = Math.floor(maxBytes / 1024 / 1024);
  const sizeError = "Image must be " + maxMegabytes + " MB or smaller.";
  if (encoded.length > Math.ceil(maxBytes / 3) * 4) {
    return { status: 413, error: sizeError };
  }
  if (!encoded) return { status: 400, error: "Image data is invalid." };

  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length > maxBytes) return { status: 413, error: sizeError };
  const canonical = bytes.toString("base64");
  if (!bytes.length || (encoded !== canonical && encoded !== canonical.replace(/=+$/, ""))) {
    return { status: 400, error: "Image data is invalid." };
  }
  if (!matchesImageSignature(bytes, mimeType)) {
    return { status: 400, error: "The image content does not match its file type." };
  }
  return { mimeType, bytes };
}
