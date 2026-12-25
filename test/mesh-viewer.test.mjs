import test from "node:test";
import assert from "node:assert/strict";
import { packMeshTriangles } from "../web/mesh-viewer.js";

const tetrahedron = {
  vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  faces: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]]
};

test("packs a closed triangle mesh as filled, depth-tested triangles", () => {
  const packed = packMeshTriangles(tetrahedron, 0.62);
  assert.equal(packed.triangleCount, 4);
  assert.equal(packed.vertexCount, 12);
  assert.equal(packed.data.length, 72);
  assert.equal(packed.colors.length, 36);
  assert.ok([0.3, 0.91, 0.83].every((value, index) => Math.abs(packed.colors[index] - value) < 1e-6));
  assert.ok([...packed.data].every(Number.isFinite));
  let maximum = 0;
  for (let offset = 0; offset < packed.data.length; offset += 6) {
    maximum = Math.max(maximum, Math.abs(packed.data[offset]), Math.abs(packed.data[offset + 1]), Math.abs(packed.data[offset + 2]));
    const length = Math.hypot(packed.data[offset + 3], packed.data[offset + 4], packed.data[offset + 5]);
    assert.ok(Math.abs(length - 1) < 1e-6);
  }
  assert.ok(maximum <= 0.825);
});

test("triangulates polygon faces into a continuous solid surface", () => {
  const packed = packMeshTriangles({
    vertices: [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]],
    faces: [[0, 1, 2, 3]]
  });
  assert.equal(packed.triangleCount, 2);
  assert.equal(packed.vertexCount, 6);
});

test("packs per-face base colors alongside the editable solid preview", () => {
  const packed = packMeshTriangles({
    vertices: tetrahedron.vertices,
    faces: [tetrahedron.faces[0], tetrahedron.faces[1]],
    faceColors: [[1, 0, 0, 1], [0.1, 0.2, 0.9, 1]]
  });
  assert.ok(new Array(3).fill([1, 0, 0]).flat().every((value, index) => Math.abs(packed.colors[index] - value) < 1e-6));
  assert.ok(new Array(3).fill([0.1, 0.2, 0.9]).flat().every((value, index) => Math.abs(packed.colors[index + 9] - value) < 1e-6));
  assert.throws(() => packMeshTriangles({
    vertices: tetrahedron.vertices, faces: [tetrahedron.faces[0]], faceColors: [[2, 0, 0]]
  }), /color/i);
});

test("rejects invalid faces and meshes outside the renderer limits", () => {
  assert.throws(() => packMeshTriangles({ vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: [[0, 1, 99]] }), /out of range/i);
  assert.throws(() => packMeshTriangles({ vertices: [[0, 0, 0]], faces: [[0, 0]] }), /face is invalid/i);
  const manyFaces = new Array(250001).fill([0, 1, 2]);
  assert.throws(() => packMeshTriangles({
    vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: manyFaces
  }), /triangle limit/i);
  assert.throws(() => packMeshTriangles({
    vertices: new Array(250001).fill([0, 0, 0]), faces: [[0, 0, 0]]
  }), /3D mesh/i);
});
