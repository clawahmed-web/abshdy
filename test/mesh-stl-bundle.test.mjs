import assert from "node:assert/strict";
import test from "node:test";
import { createMeshObject, createPrimitiveMesh, deleteMeshTriangles } from "../web/mesh-editor.js";
import { exportStlBundle } from "../web/mesh-stl-bundle.js";
import { createStoredZip } from "../web/zip-store.js";

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function readStoredZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const files = new Map();
  let offset = 0;
  while (offset + 4 <= bytes.length && view.getUint32(offset, true) === 0x04034B50) {
    const method = view.getUint16(offset + 8, true);
    assert.equal(method, 0, "ZIP bundle uses the supported store method");
    const checksum = view.getUint32(offset + 14, true);
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength));
    const content = bytes.slice(dataStart, dataStart + size);
    assert.equal(content.length, size);
    assert.equal(crc32(content), checksum, `${name} has a valid ZIP checksum`);
    files.set(name, content);
    offset = dataStart + size;
  }
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054B50, "ZIP has a valid end record");
  assert.equal(view.getUint16(bytes.length - 14, true), files.size, "central index counts every part");
  return files;
}

test("STL bundle exports every scene part separately in world millimeters", () => {
  const first = createMeshObject(createPrimitiveMesh("Box"), { id: "one", name: "Body / shell" });
  first.transform.position = [25, 0, 0];
  const second = createMeshObject(createPrimitiveMesh("Box"), { id: "two", name: "Body / shell" });
  second.transform.position = [-25, 0, 0];

  const files = readStoredZip(exportStlBundle([first, second]));
  assert.deepEqual([...files.keys()], ["01-Body---shell.stl", "02-Body---shell.stl", "README.txt"]);
  for (const [filename, index, object] of [
    ["01-Body---shell.stl", 1, first], ["02-Body---shell.stl", 2, second]
  ]) {
    const stl = files.get(filename);
    const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength);
    assert.equal(new TextDecoder().decode(stl.subarray(0, 80)).replace(/\0+$/g, ""), `Abshdy part ${index}; units=mm`);
    assert.equal(view.getUint32(80, true), 12);
    assert.equal(stl.length, 84 + 12 * 50);
    const firstVertex = object.mesh.vertices[object.mesh.faces[0][0]];
    assert.equal(view.getFloat32(96, true), firstVertex[0] + object.transform.position[0]);
  }
  const readme = new TextDecoder().decode(files.get("README.txt"));
  assert.match(readme, /Units: millimeters/);
  assert.match(readme, /STL does not preserve color/);
  assert.match(readme, /01-Body---shell\.stl/);
});

test("STL bundle rejects an open part and an empty scene", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), { id: "open", name: "Open part" });
  const open = deleteMeshTriangles([source], source.id, [{ faceIndex: 0, triangleIndex: 0 }]);
  assert.throws(() => exportStlBundle(open), /closed/i);
  assert.throws(() => exportStlBundle([]), /between 1 and 64/i);
});

test("shared ZIP writer accepts binary payloads and rejects unsafe or oversized entries", () => {
  const bytes = createStoredZip([{ name: "parts/one.stl", content: new Uint8Array([0, 1, 2, 255]) }]);
  assert.equal(readStoredZip(bytes).get("parts/one.stl").at(-1), 255);
  assert.throws(() => createStoredZip([{ name: "../escape.stl", content: new Uint8Array() }]), /unsafe path/i);
  assert.throws(() => createStoredZip([
    { name: "Part.stl", content: "one" }, { name: "part.STL", content: "two" }
  ]), /unique/i);
  assert.throws(() => createStoredZip([{ name: "large.bin", content: "too large" }], { maxBytes: 30 }), /safe export size/i);
});
