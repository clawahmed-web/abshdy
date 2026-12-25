export const DEFAULT_MAX_PDF_BYTES = 20 * 1024 * 1024;

export function validatePdfPayload(payload, maxBytes = DEFAULT_MAX_PDF_BYTES) {
  if (payload?.mimeType !== "application/pdf") {
    return { status: 415, error: "Upload a PDF file." };
  }
  const encoded = typeof payload?.data === "string" ? payload.data : "";
  const sizeError = "PDF must be " + Math.floor(maxBytes / 1024 / 1024) + " MB or smaller.";
  if (encoded.length > Math.ceil(maxBytes / 3) * 4) return { status: 413, error: sizeError };
  if (!encoded) return { status: 400, error: "PDF data is invalid." };
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length > maxBytes) return { status: 413, error: sizeError };
  const canonical = bytes.toString("base64");
  if (!bytes.length || (encoded !== canonical && encoded !== canonical.replace(/=+$/, ""))) {
    return { status: 400, error: "PDF data is invalid." };
  }
  if (bytes.length < 5 || bytes.toString("ascii", 0, 5) !== "%PDF-") {
    return { status: 400, error: "PDF content does not match its file type." };
  }
  return { bytes };
}
