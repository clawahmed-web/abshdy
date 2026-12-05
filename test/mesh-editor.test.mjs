import { test } from "node:test";
import assert from "node:assert/strict";
import { validateClosedMesh } from "../web/photo-relief.js";
import {
  appendMeshObject,
  combineMeshObjects,
  createMeshObject,
  createPrimitiveMesh,
  duplicateMeshObject,
  exportObjFromObjects,
  removeMeshObject
} from "../web/mesh-editor.js";

test("cube, sphere, and cylinder primitives are closed printable solids", () => {
  for (const kind of ["Box", "Sphere", "Cylinder"]) {
    const object = createMeshObject(createPrimitiveMesh(kind), { id: kind, name: kind });
    const mesh = combineMeshObjects([object]);
    assert.equal(validateClosedMesh(mesh).valid, true, kind + " should have closed outward geometry");
  }
});

test("scene editing adds, duplicates, transforms, combines, and removes separate objects", () => {
  const first = createMeshObject(createPrimitiveMesh("Box"), { id: "one", name: "Base" });
  first.transform.position = [3, 4, 5];
  first.transform.scale = [2, 1, 1];
  let objects = appendMeshObject([], first);
  const copyId = "two";
  objects = duplicateMeshObject(objects, first.id, copyId);
  assert.equal(objects.length, 2);
  assert.equal(objects[1].mesh, objects[0].mesh);
  assert.deepEqual(objects[1].transform.position, [23, 4, 5]);

  const combined = combineMeshObjects(objects);
  assert.equal(combined.vertices.length, 16);
  assert.equal(combined.faces.length, 24);
  assert.deepEqual(combined.vertices[0], [-17, -6, -5]);
  assert.deepEqual(combined.vertices[8], [3, -6, -5]);
  assert.equal(validateClosedMesh(combined).valid, true);
  objects = removeMeshObject(objects, first.id);
  assert.deepEqual(objects.map(item => item.id), [copyId]);
});

test("OBJ export includes named objects and their editable world transforms", () => {
  const cube = createMeshObject(createPrimitiveMesh("Box"), { id: "a", name: "Main body" });
  cube.transform.position = [12, 0, 0];
  const cylinder = createMeshObject(createPrimitiveMesh("Cylinder"), { id: "b", name: "Added part" });
  cylinder.transform.rotation = [0, 0, 90];
  const text = exportObjFromObjects([cube, cylinder]);
  assert.match(text, /o Main_body/);
  assert.match(text, /o Added_part/);
  assert.match(text, /v 2\.00000 -10\.00000 -10\.00000/);
  assert.match(text, /f 1 4 3 2/);
});

test("editor rejects malformed meshes, unsafe transforms, and stale selections", () => {
  assert.throws(() => createMeshObject({ vertices: [[0, 0, 0]], faces: [] }, { id: "bad" }), /usable mesh/i);
  const cube = createMeshObject(createPrimitiveMesh("Box"), { id: "a", name: "Box" });
  cube.transform.scale[0] = 0;
  assert.throws(() => combineMeshObjects([cube]), /transform/i);
  assert.throws(() => duplicateMeshObject([cube], "missing", "copy"), /select an object/i);
});

test("duplicate stays inside the editable position limits", () => {
  const cube = createMeshObject(createPrimitiveMesh("Box"), { id: "edge", name: "Edge" });
  cube.transform.position[0] = 1000;
  const copy = duplicateMeshObject([cube], "edge", "edge-copy");
  assert.equal(copy[1].transform.position[0], 980);
  assert.doesNotThrow(() => combineMeshObjects(copy));
});

