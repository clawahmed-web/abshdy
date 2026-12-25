import test from "node:test";
import assert from "node:assert/strict";
import { parseObjMesh, parseObjScene } from "../web/obj-mesh.js";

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

test("imports OBJ material groups with MTL colors and PBR hints", () => {
  const obj = [
    "v 0 0 0", "v 1 0 0", "v 1 1 0", "v 0 1 0", "v 0 0 1",
    "usemtl Red paint", "f 1 2 5", "f 2 3 5",
    "usemtl Blue paint", "f 3 4 5", "f 4 1 5"
  ].join("\n");
  const mtl = [
    "newmtl Red paint", "Kd 1 0.1 0.05", "Pm 0.25", "Pr 0.4", "d 0.75",
    "newmtl Blue paint", "Kd 0.05 0.2 1"
  ].join("\n");
  const parts = parseObjScene(obj, mtl);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].name, "Red paint");
  assert.equal(parts[0].mesh.faces.length, 2);
  assert.deepEqual(parts[0].material.baseColorFactor, [1, 0.1, 0.05, 0.75]);
  assert.equal(parts[0].material.alphaMode, "BLEND");
  assert.equal(parts[0].material.metallicFactor, 0.25);
  assert.equal(parts[0].material.roughnessFactor, 0.4);
  assert.deepEqual(parts[1].material.baseColorFactor, [0.05, 0.2, 1, 1]);
  assert.ok(parts.every(part => Math.max(...part.mesh.vertices.flat().map(Math.abs)) <= 50));
});

test("rejects invalid MTL colors and still imports OBJ without a material file", () => {
  const obj = [
    "v 0 0 0", "v 1 0 0", "v 1 1 0", "f 1 2 3"
  ].join("\n");
  assert.equal(parseObjScene(obj)[0].material, null);
  assert.throws(() => parseObjScene(obj, "newmtl Bad\nKd 2 0 0"), /diffuse color/i);
});

test("TripoSR-style OBJ RGB vertices become editable triangle colors", () => {
  const obj = [
    "v 0 0 0 1 0 0 # red", "v 1 0 0 0 1 0", "v 0 1 0 0 0 1",
    "v 0 0 1 0 0 0", "usemtl Generated", "f 1 2 3", "f 1 2 4"
  ].join("\n");
  const mesh = parseObjMesh(obj);
  assert.deepEqual(mesh.faces, [[0, 1, 2], [0, 1, 3]]);
  assert.deepEqual(mesh.faceColors, [[1/3, 1/3, 1/3], [1/3, 1/3, 0]]);
  const [part] = parseObjScene(obj, "newmtl Generated\nKd 0.1 0.3 0.4");
  assert.deepEqual(part.material.baseColorFactor, [0.1, 0.3, 0.4, 1]);
  assert.deepEqual(part.material.faceColors, mesh.faceColors);
});

test("ordinary OBJ homogeneous values and invalid optional RGB preserve geometry", () => {
  const obj = "v 0 0 0 0.5\nv 1 0 0 2 0 1\nv 0 1 0 0 0 NaN\nf 1 2 3";
  assert.equal(parseObjMesh(obj).faces.length, 1);
  assert.equal(parseObjMesh(obj).faceColors, undefined);
  assert.equal(parseObjScene(obj)[0].material, null);
});
