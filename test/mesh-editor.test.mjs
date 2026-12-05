import { test } from "node:test";
import assert from "node:assert/strict";
import { validateClosedMesh } from "../web/photo-relief.js";
import {
  appendMeshObject,
  combineMeshObjects,
  createMeshVertexDragContext,
  createMeshObject,
  createPrimitiveMesh,
  duplicateMeshObject,
  exportObjFromObjects,
  getMeshVertex,
  getMeshVertexInView,
  moveMeshVertexInView,
  pickMeshVertex,
  removeMeshObject,
  setMeshVertex
} from "../web/mesh-editor.js";
import { packMeshTriangles } from "../web/mesh-viewer.js";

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

test("mesh vertex selection and canvas dragging change the underlying geometry", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Shape" });
  const objects = [object];
  const selected = pickMeshVertex(objects, object.id, null, 100, 100, 91.25, 8.75, 2);
  assert.equal(selected.index, 6);
  const context = createMeshVertexDragContext(objects, object.id, selected.index, null);
  const edited = moveMeshVertexInView(objects, context, 80, 20, 100, 100);
  const expected = 0.6 / (1.65 / 20);
  const movedVertex = getMeshVertex(edited, object.id, 6);
  assert.ok(Math.abs(movedVertex[0] - expected) < 1e-9);
  assert.ok(Math.abs(movedVertex[1] - expected) < 1e-9);
  assert.equal(movedVertex[2], 10);
  assert.notDeepEqual(edited[0].mesh.vertices, object.mesh.vertices);
  assert.match(exportObjFromObjects(edited), new RegExp("v " + expected.toFixed(5) + " " + expected.toFixed(5) + " 10\\.00000"));
});

test("coordinate editing validates finite bounded values and retains mesh topology", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Shape" });
  const edited = setMeshVertex([object], object.id, 6, [4, 5, 6]);
  assert.deepEqual(getMeshVertex(edited, object.id, 6), [4, 5, 6]);
  assert.deepEqual(edited[0].mesh.faces, object.mesh.faces);
  assert.throws(() => setMeshVertex(edited, object.id, 6, [0, Infinity, 0]), /finite/i);
  assert.throws(() => setMeshVertex(edited, object.id, 6, [0, 1001, 0]), /1000/i);
});

test("dragging a point keeps the same geometry under object and camera rotations", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Shape" });
  object.transform.position = [12, -8, 3];
  object.transform.rotation = [20, -30, 15];
  object.transform.scale = [1.2, 0.8, 1.4];
  const camera = { rx: 0.25, ry: -0.12, rz: 0.3 };
  const objects = [object];
  const view = getMeshVertexInView(objects, object.id, 6, camera);
  const packed = packMeshTriangles(combineMeshObjects(objects, camera), 1);
  const x = ((view[0] - packed.center[0]) * packed.scale * 0.5 + 0.5) * 100;
  const y = (0.5 - (view[1] - packed.center[1]) * packed.scale * 0.5) * 100;
  const selected = pickMeshVertex(objects, object.id, camera, 100, 100, x, y, 2);
  assert.equal(selected.index, 6);
  const edited = moveMeshVertexInView(objects,
    createMeshVertexDragContext(objects, object.id, selected.index, camera),
    selected.x, selected.y, 100, 100);
  const original = getMeshVertex(objects, object.id, 6);
  const restored = getMeshVertex(edited, object.id, 6);
  assert.ok(restored.every((value, axis) => Math.abs(value - original[axis]) < 1e-9));
});
