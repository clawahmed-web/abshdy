const encoder = new TextEncoder();
const DEFAULT_MAX_BYTES = 96 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 256;

function bytesFor(content) {
  if (typeof content === "string") return encoder.encode(content);
  if (content instanceof Uint8Array) return content;
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  throw new TypeError("ZIP entry content must be text or bytes.");
}

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function safeEntryName(name) {
  if (typeof name !== "string" || !name || name.includes("\\") || name.includes("\0") || name.startsWith("/")) {
    throw new TypeError("ZIP entry name is invalid.");
  }
  const segments = name.split("/");
  if (segments.some(segment => !segment || segment === "." || segment === "..")) {
    throw new TypeError("ZIP entry name cannot contain unsafe path segments.");
  }
  return name.normalize("NFC");
}

export function createStoredZip(entries, { maxBytes = DEFAULT_MAX_BYTES, maxEntries = DEFAULT_MAX_ENTRIES } = {}) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > Math.min(0xFFFF, maxEntries)) {
    throw new TypeError("ZIP entry count is outside the supported limit.");
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 22 || !Number.isSafeInteger(maxEntries) || maxEntries < 1) {
    throw new TypeError("ZIP size and entry limits are invalid.");
  }
  const names = new Set();
  const prepared = entries.map(entry => {
    const name = safeEntryName(entry?.name);
    const key = name.toLocaleLowerCase("en-US");
    if (names.has(key)) throw new TypeError("ZIP entry names must be unique.");
    names.add(key);
    return { name: encoder.encode(name), data: bytesFor(entry.content) };
  });
  const total = prepared.reduce((sum, entry) => sum + 30 + entry.name.length + entry.data.length + 46 + entry.name.length, 22);
  if (total > maxBytes || total > 0xFFFFFFFF || prepared.some(entry =>
    entry.name.length > 0xFFFF || entry.data.length > 0xFFFFFFFF)) {
    throw new TypeError("The ZIP file exceeds the safe export size.");
  }

  const localParts = [], centralParts = [];
  let localOffset = 0, centralSize = 0;
  for (const entry of prepared) {
    const checksum = crc32(entry.data);
    const local = new Uint8Array(30 + entry.name.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034B50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0x0021, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, entry.data.length, true);
    localView.setUint32(22, entry.data.length, true);
    localView.setUint16(26, entry.name.length, true);
    localView.setUint16(28, 0, true);
    local.set(entry.name, 30);
    localParts.push(local, entry.data);

    const central = new Uint8Array(46 + entry.name.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014B50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0x0021, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, entry.data.length, true);
    centralView.setUint32(24, entry.data.length, true);
    centralView.setUint16(28, entry.name.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localOffset, true);
    central.set(entry.name, 46);
    centralParts.push(central);
    localOffset += local.length + entry.data.length;
    centralSize += central.length;
  }

  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054B50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, prepared.length, true);
  endView.setUint16(10, prepared.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, localOffset, true);
  endView.setUint16(20, 0, true);

  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of [...localParts, ...centralParts, end]) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}
