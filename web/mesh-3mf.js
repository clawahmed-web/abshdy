import { combineMeshObjects } from "./mesh-editor.js";
import { validateClosedMesh } from "./photo-relief.js";

const encoder = new TextEncoder();
const CORE_NAMESPACE = "http://schemas.microsoft.com/3dmanufacturing/core/2015/02";
const MATERIAL_NAMESPACE = "http://schemas.microsoft.com/3dmanufacturing/material/2015/02";
const MAX_3MF_PARTS = 64;
const MAX_3MF_VERTICES = 250_000;
const MAX_3MF_TRIANGLES = 250_000;
const MAX_3MF_PACKAGE_BYTES = 96 * 1024 * 1024;

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[character]);
}

function mm(value) {
  if (!Number.isFinite(value)) throw new TypeError("3MF coordinates must be finite numbers.");
  const rounded = Math.round(value * 1_000_000) / 1_000_000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function hexChannel(value) {
  if (!Number.isFinite(value)) throw new TypeError("3MF colors must use finite sRGB channels.");
  return Math.round(Math.max(0, Math.min(1, value)) * 255).toString(16).padStart(2, "0").toUpperCase();
}

function rgbaHex(color, alpha = 1) {
  const rgb = Array.isArray(color) ? color : [];
  if (rgb.length < 3) throw new TypeError("A 3MF surface color must have three channels.");
  return "#" + hexChannel(rgb[0]) + hexChannel(rgb[1]) + hexChannel(rgb[2]) + hexChannel(alpha);
}

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function storedZip(entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 0xFFFF) {
    throw new TypeError("3MF package entry count is outside the supported limit.");
  }
  const prepared = entries.map(entry => ({
    name: encoder.encode(entry.name),
    data: encoder.encode(entry.content)
  }));
  const total = prepared.reduce((sum, entry) => sum + 30 + entry.name.length + entry.data.length + 46 + entry.name.length, 22);
  if (total > MAX_3MF_PACKAGE_BYTES || total > 0xFFFFFFFF || prepared.some(entry =>
    entry.name.length > 0xFFFF || entry.data.length > 0xFFFFFFFF)) {
    throw new TypeError("The 3MF file exceeds the safe export size.");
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

function preparePart(object, objectIndex) {
  if (!object?.mesh || !Array.isArray(object.mesh.vertices) || !Array.isArray(object.mesh.faces)) {
    throw new TypeError("Every 3MF part must have a valid editable mesh.");
  }
  if (object.mesh.vertices.length > MAX_3MF_VERTICES || object.mesh.faces.reduce((sum, face) =>
    sum + (Array.isArray(face) ? Math.max(0, face.length - 2) : 0), 0) > MAX_3MF_TRIANGLES) {
    throw new TypeError("The 3MF part exceeds the safe geometry limit; reduce mesh detail first.");
  }
  const mesh = combineMeshObjects([object]);
  const validation = validateClosedMesh(mesh);
  if (!validation.valid) {
    throw new TypeError("Every 3MF part must be a closed, consistently oriented mesh. " + validation.errors.join(" "));
  }
  const triangleCount = mesh.faces.reduce((sum, face) => sum + face.length - 2, 0);
  if (mesh.vertices.length < 4 || triangleCount < 4) {
    throw new TypeError("Every 3MF model part needs at least four vertices and four triangles.");
  }
  const fallback = object.material?.baseColorFactor || [0.3, 0.91, 0.83, 1];
  const faceColors = Array.isArray(mesh.faceColors) && mesh.faceColors.length === mesh.faces.length ? mesh.faceColors : null;
  return {
    id: objectIndex + 2,
    name: String(object.name || `Part ${objectIndex + 1}`).slice(0, 120),
    mesh,
    triangleCount,
    colorAt(faceIndex) {
      const color = faceColors?.[faceIndex] || fallback;
      return rgbaHex(color, Number.isFinite(fallback[3]) ? fallback[3] : 1);
    }
  };
}

function makeModelXml(parts) {
  const palette = [], colorIndex = new Map();
  const colorFor = (part, faceIndex) => {
    const color = part.colorAt(faceIndex);
    if (!colorIndex.has(color)) {
      colorIndex.set(color, palette.length);
      palette.push(color);
    }
    return colorIndex.get(color);
  };

  const objects = parts.map(part => {
    const vertices = part.mesh.vertices.map(vertex =>
      `<vertex x="${mm(vertex[0])}" y="${mm(vertex[1])}" z="${mm(vertex[2])}"/>`
    ).join("");
    const triangles = [];
    for (let faceIndex = 0; faceIndex < part.mesh.faces.length; faceIndex++) {
      const face = part.mesh.faces[faceIndex];
      const property = colorFor(part, faceIndex);
      for (let index = 1; index < face.length - 1; index++) {
        triangles.push(`<triangle v1="${face[0]}" v2="${face[index]}" v3="${face[index + 1]}" p1="${property}" pid="1"/>`);
      }
    }
    return `<object id="${part.id}" name="${xmlEscape(part.name)}" type="model"><mesh><vertices>${vertices}</vertices><triangles>${triangles.join("")}</triangles></mesh></object>`;
  }).join("");
  const colors = palette.map(color => `<m:color color="${color}"/>`).join("");
  const items = parts.map(part => `<item objectid="${part.id}"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="${CORE_NAMESPACE}" xmlns:m="${MATERIAL_NAMESPACE}"><metadata name="Title">Abshdy 3D Studio</metadata><resources><m:colorgroup id="1">${colors}</m:colorgroup>${objects}</resources><build>${items}</build></model>`;
}

export function exportThreeMfPackage(objects) {
  if (!Array.isArray(objects) || objects.length < 1 || objects.length > MAX_3MF_PARTS) {
    throw new TypeError("Choose between 1 and 64 model parts for 3MF export.");
  }
  const estimatedVertices = objects.reduce((sum, object) => sum + (object?.mesh?.vertices?.length || 0), 0);
  const estimatedTriangles = objects.reduce((sum, object) => sum + (object?.mesh?.faces || []).reduce((partSum, face) =>
    partSum + (Array.isArray(face) ? Math.max(0, face.length - 2) : 0), 0), 0);
  if (estimatedVertices > MAX_3MF_VERTICES || estimatedTriangles > MAX_3MF_TRIANGLES) {
    throw new TypeError("The 3MF scene is too detailed to export safely; reduce mesh detail first.");
  }
  const parts = objects.map(preparePart);
  const totalVertices = parts.reduce((sum, part) => sum + part.mesh.vertices.length, 0);
  const totalTriangles = parts.reduce((sum, part) => sum + part.triangleCount, 0);
  if (totalVertices > MAX_3MF_VERTICES || totalTriangles > MAX_3MF_TRIANGLES) {
    throw new TypeError("The 3MF scene is too detailed to export safely; reduce mesh detail first.");
  }
  const model = makeModelXml(parts);
  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/3D/3dmodel.model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`;
  const rootRelationships = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
  return storedZip([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rootRelationships },
    { name: "3D/3dmodel.model", content: model }
  ]);
}
