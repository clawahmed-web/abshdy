import test from "node:test";
import assert from "node:assert/strict";
import { parseGlbScene } from "../web/glb-mesh.js";

function makeGlb({ mutateJson = value => value, texture = false } = {}) {
  const baseBinary = new Uint8Array(texture ? 80 : 72);
  const view = new DataView(baseBinary.buffer);
  const positions = [
    [0, 0, 0], [0.1, 0, 0], [0, 0.1, 0], [0, 0, 0.1]
  ];
  positions.flat().forEach((value, index) => view.setFloat32(index * 4, value, true));
  [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3].forEach((value, index) => view.setUint16(48 + index * 2, value, true));
  if (texture) baseBinary.set([137, 80, 78, 71, 13, 10, 26, 10], 72);
  const json = mutateJson({
    asset: { version: "2.0" },
    buffers: [{ byteLength: baseBinary.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 48 },
      { buffer: 0, byteOffset: 48, byteLength: 24 },
      ...(texture ? [{ buffer: 0, byteOffset: 72, byteLength: 8 }] : [])
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 4, type: "VEC3" },
      { bufferView: 1, componentType: 5123, count: 12, type: "SCALAR" }
    ],
    materials: [
      { name: "Red", pbrMetallicRoughness: { baseColorFactor: [1, 0.1, 0.05, 1], metallicFactor: 0.3, roughnessFactor: 0.6,
        ...(texture ? { baseColorTexture: { index: 0 } } : {}) } },
      { name: "Blue", pbrMetallicRoughness: { baseColorFactor: [0.05, 0.2, 1, 1] }, doubleSided: true }
    ],
    ...(texture ? { images: [{ bufferView: 2, mimeType: "image/png" }], textures: [{ source: 0 }] } : {}),
    meshes: [{ name: "Tetra", primitives: [
      { attributes: { POSITION: 0 }, indices: 1, material: 0 },
      { attributes: { POSITION: 0 }, indices: 1, material: 1 }
    ] }],
    nodes: [{ name: "Moved", mesh: 0, translation: [0.1, 0, 0] }],
    scenes: [{ nodes: [0] }], scene: 0
  });
  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonLength = Math.ceil(jsonBytes.length / 4) * 4;
  const totalLength = 12 + 8 + jsonLength + 8 + baseBinary.length;
  const bytes = new Uint8Array(totalLength);
  const data = new DataView(bytes.buffer);
  data.setUint32(0, 0x46546c67, true);
  data.setUint32(4, 2, true);
  data.setUint32(8, totalLength, true);
  data.setUint32(12, jsonLength, true);
  data.setUint32(16, 0x4e4f534a, true);
  bytes.set(jsonBytes, 20);
  bytes.fill(0x20, 20 + jsonBytes.length, 20 + jsonLength);
  const binaryOffset = 20 + jsonLength;
  data.setUint32(binaryOffset, baseBinary.length, true);
  data.setUint32(binaryOffset + 4, 0x004e4942, true);
  bytes.set(baseBinary, binaryOffset + 8);
  return bytes.buffer;
}

test("imports GLB triangle parts, converts meters to millimeters, and retains material colors", () => {
  const scene = parseGlbScene(makeGlb());
  assert.equal(scene.units, "mm");
  assert.equal(scene.sourceUnits, "m");
  assert.equal(scene.objects.length, 2);
  assert.equal(scene.objects[0].name.includes("Moved"), true);
  assert.deepEqual(scene.objects[0].material.baseColorFactor, [1, 0.1, 0.05, 1]);
  assert.equal(scene.objects[0].material.metallicFactor, 0.3);
  assert.equal(scene.objects[0].material.roughnessFactor, 0.6);
  assert.equal(scene.objects[1].material.doubleSided, true);
  assert.ok(Math.abs(scene.objects[0].mesh.vertices[0][0] - 100) < 1e-5);
  assert.ok(Math.abs(scene.objects[0].mesh.vertices[1][0] - 200) < 1e-5);
});

test("retains an embedded base color image within the texture size cap", () => {
  const scene = parseGlbScene(makeGlb({ texture: true }));
  const texture = scene.objects[0].material.baseColorTexture;
  assert.equal(texture.mimeType, "image/png");
  assert.deepEqual([...texture.bytes], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(texture.texCoord, 0);
});

test("rejects malformed GLB headers, external buffers, and out-of-range accessors", () => {
  const wrongLength = new Uint8Array(makeGlb());
  new DataView(wrongLength.buffer).setUint32(8, wrongLength.length - 4, true);
  assert.throws(() => parseGlbScene(wrongLength), /header|length/i);
  assert.throws(() => parseGlbScene(makeGlb({ mutateJson: json => ({ ...json, buffers: [{ uri: "https://example.invalid/model.bin", byteLength: 72 }] }) })), /external/i);
  assert.throws(() => parseGlbScene(makeGlb({ mutateJson: json => ({
    ...json, accessors: [{ ...json.accessors[0], byteOffset: 1000 }, json.accessors[1]]
  }) })), /exceeds its buffer view/i);
});

test("rejects unsupported primitive modes and material alpha values", () => {
  assert.throws(() => parseGlbScene(makeGlb({ mutateJson: json => ({
    ...json, meshes: [{ ...json.meshes[0], primitives: json.meshes[0].primitives.map(item => ({ ...item, mode: 1 })) }]
  }) })), /triangle.*only/i);
  assert.throws(() => parseGlbScene(makeGlb({ mutateJson: json => ({
    ...json, materials: [{ ...json.materials[0], alphaCutoff: 2 }, json.materials[1]]
  }) })), /alpha/i);
});
