import test from "node:test";
import assert from "node:assert/strict";
import { parseObjMesh } from "../web/obj-mesh.js";

test("parses OBJ vertices and triangulates polygon faces", () => {
  const mesh = parseObjMesh([
    "# simple quad",
    "v 0 0 0",
    "v 1 0 0",
    "v 1 1 0",
    "v 0 1 0",
    "v 0 0 1",
    "f 1/1/1 2/2/1 3/3/1 4/4/1",
    "f -4 -3 -2",
    "f 1 2 5"
  ].join("\n"));
  assert.equal(mesh.vertices.length, 5);
  assert.equal(mesh.faces.length, 4);
  assert.deepEqual(mesh.faces[0], [0, 1, 2]);
  assert.deepEqual(mesh.faces[1], [0, 2, 3]);
  assert.deepEqual(mesh.faces[2], [1, 2, 3]);
  const dimensions = [0, 1, 2].map(axis =>
    Math.max(...mesh.vertices.map(vertex => vertex[axis])) - Math.min(...mesh.vertices.map(vertex => vertex[axis])));
  assert.equal(Math.max(...dimensions), 100);
  assert.equal(mesh.units, "mm");
});

test("rejects invalid and non-finite OBJ geometry", () => {
  assert.throws(() => parseObjMesh("v 0 0 NaN\nf 1 1 1"), /non-finite/i);
  assert.throws(() => parseObjMesh([
    "v 0 0 0", "v 1 0 0", "v 1 1 0", "v 0 1 0", "v 0 0 1",
    "f 1 2 99", "f 1 3 4", "f 1 4 5", "f 1 2 5"
  ].join("\n")), /out of range/i);
  assert.throws(() => parseObjMesh("# no geometry"), /usable 3D mesh/i);
});
