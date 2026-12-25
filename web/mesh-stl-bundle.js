import { combineMeshObjects } from "./mesh-editor.js";
import { exportBinaryStl, validateClosedMesh } from "./photo-relief.js";
import { createStoredZip } from "./zip-store.js";

const MAX_STL_BUNDLE_PARTS = 64;
const MAX_STL_BUNDLE_VERTICES = 250_000;
const MAX_STL_BUNDLE_TRIANGLES = 250_000;
const MAX_STL_BUNDLE_BYTES = 96 * 1024 * 1024;

function partFilename(object, index, usedNames) {
  let name = String(object.name || `Part ${index + 1}`).normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-").replace(/[. ]+$/g, "").slice(0, 80);
  if (!name || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name)) name = `Part-${index + 1}`;
  const prefix = String(index + 1).padStart(2, "0");
  let filename = `${prefix}-${name}.stl`;
  let suffix = 2;
  while (usedNames.has(filename.toLowerCase())) filename = `${prefix}-${name}-${suffix++}.stl`;
  usedNames.add(filename.toLowerCase());
  return filename;
}

export function exportStlBundle(objects) {
  if (!Array.isArray(objects) || objects.length < 1 || objects.length > MAX_STL_BUNDLE_PARTS) {
    throw new TypeError("Choose between 1 and 64 printable model parts for STL bundle export.");
  }
  const estimatedVertices = objects.reduce((sum, object) => sum + (object?.mesh?.vertices?.length || 0), 0);
  const estimatedTriangles = objects.reduce((sum, object) => sum + (object?.mesh?.faces || []).reduce((partSum, face) =>
    partSum + (Array.isArray(face) ? Math.max(0, face.length - 2) : 0), 0), 0);
  if (estimatedVertices > MAX_STL_BUNDLE_VERTICES || estimatedTriangles > MAX_STL_BUNDLE_TRIANGLES) {
    throw new TypeError("The STL bundle is too detailed to export safely; reduce mesh detail first.");
  }

  const usedNames = new Set();
  const files = [];
  const manifest = [
    "Abshdy printable mesh parts",
    "Units: millimeters",
    "Each STL file is a separate scene part. STL does not preserve color.",
    "Review orientation, supports, printer, and material settings in your slicer.",
    ""
  ];
  let totalVertices = 0, totalTriangles = 0;
  for (let index = 0; index < objects.length; index++) {
    const object = objects[index];
    if (!object?.mesh || !Array.isArray(object.mesh.vertices) || !Array.isArray(object.mesh.faces)) {
      throw new TypeError("Every STL bundle part must have a valid editable mesh.");
    }
    totalVertices += object.mesh.vertices.length;
    totalTriangles += object.mesh.faces.reduce((sum, face) => sum + (Array.isArray(face) ? Math.max(0, face.length - 2) : 0), 0);
    if (totalVertices > MAX_STL_BUNDLE_VERTICES || totalTriangles > MAX_STL_BUNDLE_TRIANGLES) {
      throw new TypeError("The STL bundle is too detailed to export safely; reduce mesh detail first.");
    }
    const mesh = combineMeshObjects([object]);
    const validation = validateClosedMesh(mesh);
    if (!validation.valid) {
      throw new TypeError(`Every STL bundle part must be a closed, consistently oriented mesh. ${validation.errors.join(" ")}`);
    }
    const filename = partFilename(object, index, usedNames);
    const bytes = exportBinaryStl(mesh, { header: `Abshdy part ${index + 1}; units=mm` });
    files.push({ name: filename, content: bytes });
    manifest.push(`${filename} — ${mesh.faces.length} triangles`);
  }
  files.push({ name: "README.txt", content: manifest.join("\n") + "\n" });
  return createStoredZip(files, { maxBytes: MAX_STL_BUNDLE_BYTES, maxEntries: MAX_STL_BUNDLE_PARTS + 1 });
}
