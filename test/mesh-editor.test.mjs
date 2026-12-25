import { test } from "node:test";
import assert from "node:assert/strict";
import { validateClosedMesh } from "../web/photo-relief.js";
import { exportThreeMfPackage } from "../web/mesh-3mf.js";
import {
  appendMeshObject,
  applyMeshObjectAxisPermutation,
  applyMeshBoolean,
  applyMeshBrush,
  combineMeshObjects,
  createMeshBrushContext,
  createMeshObjectDragContext,
  createMeshVertexDragContext,
  createMeshObject,
  createPrimitiveMesh,
  getBoxDimensions,
  getSphereDimensions,
  getCylinderDimensions,
  exportObjMtlPackage,
  deleteMeshTriangles,
  duplicateMeshObject,
  extrudeMeshTriangles,
  exportObjFromObjects,
  getMeshAxisBounds,
  getMeshPlaneBounds,
  getMeshVertex,
  getMeshVertexInView,
  moveMeshObjectInView,
  moveMeshVertexInView,
  pickMeshObject,
  pickMeshVertex,
  pickMeshSurface,
  projectMeshTriangles,
  repairMeshHoles,
  removeMeshObject,
  splitMeshObjectAtPlane,
  splitMeshObjectIntoEqualParts,
  setMeshVertex,
  setBoxDimensions,
  setSphereDimensions,
  setCylinderDimensions,
  setMeshObjectColor,
  setMeshFaceColors,
  subdivideMeshObject,
  deleteMeshFace
} from "../web/mesh-editor.js";
import { packMeshTriangles } from "../web/mesh-viewer.js";
import { inspectMeshForPrint } from "../web/mesh-print.js";

test("cube, sphere, and cylinder primitives are closed printable solids", () => {
  for (const kind of ["Box", "Sphere", "Cylinder"]) {
    const object = createMeshObject(createPrimitiveMesh(kind), { id: kind, name: kind });
    const mesh = combineMeshObjects([object]);
    assert.equal(validateClosedMesh(mesh).valid, true, kind + " should have closed outward geometry");
  }
});

test("applying a 90-degree axis permutation preserves world center, scale, and printable winding", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), { id: "oriented", name: "Test part" });
  source.transform = { position: [14, -9, 22], rotation: [29, -37, 11], scale: [2, 1, 0.5] };
  const beforeMesh = combineMeshObjects([source]);
  const measure = mesh => {
    const minimum = [Infinity, Infinity, Infinity], maximum = [-Infinity, -Infinity, -Infinity];
    for (const vertex of mesh.vertices) for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
    return { dimensions: minimum.map((value, axis) => maximum[axis] - value), center: minimum.map((value, axis) => (value + maximum[axis]) / 2) };
  };
  const before = measure(beforeMesh);
  for (const sourceAxes of [["X", "Y", "Z"], ["X", "Z", "Y"], ["Y", "X", "Z"], ["Y", "Z", "X"], ["Z", "X", "Y"], ["Z", "Y", "X"]]) {
    const order = sourceAxes.map(axis => ["X", "Y", "Z"].indexOf(axis));
    const oriented = applyMeshObjectAxisPermutation([source], source.id, sourceAxes)[0];
    const after = measure(combineMeshObjects([oriented]));
    assert.ok(after.dimensions.every((value, axis) => Math.abs(value - before.dimensions[order[axis]]) < 1e-7), sourceAxes.join("/"));
    assert.ok(after.center.every((value, axis) => Math.abs(value - before.center[axis]) < 1e-7), sourceAxes.join("/") + " center");
    assert.equal(validateClosedMesh(combineMeshObjects([oriented])).valid, true, sourceAxes.join("/") + " winding");
    assert.deepEqual(oriented.transform.scale, source.transform.scale);
  }
  assert.deepEqual(source.transform.rotation, [29, -37, 11], "the source object stays unchanged");
});

test("axis permutation validates the selection and requires each axis exactly once", () => {
  const part = createMeshObject(createPrimitiveMesh("Box"), { id: "part", name: "Part" });
  assert.throws(() => applyMeshObjectAxisPermutation([part], part.id, ["X", "X", "Z"]), /each of the X, Y, and Z/i);
  assert.throws(() => applyMeshObjectAxisPermutation([part], "missing", ["X", "Y", "Z"]), /no longer in the scene/i);
});

test("keeps imported material metadata and embedded bytes attached to editable parts", () => {
  const object = createMeshObject({
    vertices: [[0, 0, 0], [10, 0, 0], [0, 10, 0]], faces: [[0, 1, 2]]
  }, {
    id: "material-triangle", name: "Material triangle", kind: "imported",
    material: {
      name: "Paint", baseColorFactor: [0.8, 0.2, 0.1, 0.75], metallicFactor: 0.4, roughnessFactor: 0.3,
      alphaMode: "BLEND", baseColorTexture: { mimeType: "image/png", bytes: new Uint8Array([1, 2, 3]), texCoord: 0 }
    }
  });
  const duplicated = duplicateMeshObject([object], object.id, "material-copy")[1];
  assert.deepEqual(duplicated.material.baseColorFactor, [0.8, 0.2, 0.1, 0.75]);
  assert.deepEqual([...duplicated.material.baseColorTexture.bytes], [1, 2, 3]);
  assert.deepEqual(combineMeshObjects([object]).faceColors, [[0.8, 0.2, 0.1]]);
  assert.throws(() => createMeshObject(object.mesh, {
    id: "bad-material", material: { baseColorFactor: [2, 0, 0, 1] }
  }), /color/i);
});

test("preview zoom enlarges selection geometry without changing the exported mesh", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "zoom-box", name: "Zoom box" });
  const savedVertices = structuredClone(object.mesh.vertices);
  const savedExport = exportObjFromObjects([object]);
  const baseline = projectMeshTriangles([object], object.id, { zoom: 1 }, 200, 200, [{ faceIndex: 0, triangleIndex: 0 }])[0];
  const enlarged = projectMeshTriangles([object], object.id, { zoom: 1.5 }, 200, 200, [{ faceIndex: 0, triangleIndex: 0 }])[0];
  const width = points => Math.max(...points.map(point => point[0])) - Math.min(...points.map(point => point[0]));
  assert.ok(Math.abs(width(enlarged.points) / width(baseline.points) - 1.5) < 1e-9);
  assert.ok(pickMeshSurface([object], object.id, { zoom: 1.5 }, 200, 200,
    enlarged.points.reduce((sum, point) => sum + point[0], 0) / 3,
    enlarged.points.reduce((sum, point) => sum + point[1], 0) / 3));
  const normalPack = packMeshTriangles(combineMeshObjects([object]), 1, 1);
  const zoomPack = packMeshTriangles(combineMeshObjects([object]), 1, 1.5);
  assert.equal(zoomPack.scale / normalPack.scale, 1.5);
  assert.deepEqual(object.mesh.vertices, savedVertices);
  assert.equal(exportObjFromObjects([object]), savedExport);
  assert.throws(() => packMeshTriangles(combineMeshObjects([object]), 1, 2.1), /preview zoom/);
});

test("Box dimensions edit the actual mesh, respect scale, and preserve a printable solid", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), {
    id: "box", name: "Box", kind: "primitive", primitiveShape: "Box"
  });
  box.transform.scale = [2, 1, 0.5];
  assert.deepEqual(getBoxDimensions(box), [40, 20, 10]);

  const resized = setBoxDimensions([box], box.id, [40, 30, 12.5]);
  const updated = resized[0];
  assert.notEqual(updated, box);
  assert.deepEqual(getBoxDimensions(updated), [40, 30, 12.5]);
  assert.deepEqual(updated.transform.scale, [2, 1, 0.5]);
  assert.equal(updated.mesh.faces, box.mesh.faces, "dimension changes retain face topology");
  assert.deepEqual(getBoxDimensions(box), [40, 20, 10], "the source mesh stays unchanged");

  const combined = combineMeshObjects(resized);
  assert.equal(validateClosedMesh(combined).valid, true);
  const exportedVertices = exportObjFromObjects(resized).split(/\r?\n/)
    .filter(line => line.startsWith("v "))
    .map(line => line.split(/\s+/).slice(1).map(Number));
  const exportedDimensions = [0, 1, 2].map(axis =>
    Math.max(...exportedVertices.map(vertex => vertex[axis])) - Math.min(...exportedVertices.map(vertex => vertex[axis])));
  assert.deepEqual(exportedDimensions, [40, 30, 12.5]);
});

test("Box dimensions reject unsupported shapes and unsafe millimeter values", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), {
    id: "box", name: "Box", kind: "primitive", primitiveShape: "Box"
  });
  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), {
    id: "sphere", name: "Sphere", kind: "primitive", primitiveShape: "Sphere"
  });
  assert.equal(getBoxDimensions(sphere), null);
  assert.throws(() => setBoxDimensions([sphere], sphere.id, [20, 20, 20]), /select a Box/i);
  for (const values of [[0, 20, 20], [0.49, 20, 20], [1000.5, 20, 20], [20, NaN, 20]]) {
    assert.throws(() => setBoxDimensions([box], box.id, values), /between 0\.5 and 1000 mm/i);
  }
  assert.throws(() => createMeshObject(createPrimitiveMesh("Box"), {
    id: "bad", primitiveShape: "not-a-shape"
  }), /supported primitive/i);
});

test("Sphere uses a denser closed surface and editable axis diameters", () => {
  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), {
    id: "sphere", name: "Sphere", kind: "primitive", primitiveShape: "Sphere"
  });
  assert.equal(sphere.mesh.vertices.length, 482);
  assert.equal(sphere.mesh.faces.length, 960);
  assert.deepEqual(getSphereDimensions(sphere), [20, 20, 20]);

  const resized = setSphereDimensions([sphere], sphere.id, [40, 30, 10]);
  assert.deepEqual(getSphereDimensions(resized[0]), [40, 30, 10]);
  assert.deepEqual(getSphereDimensions(sphere), [20, 20, 20], "the original sphere remains unchanged");
  const combined = combineMeshObjects(resized);
  assert.equal(validateClosedMesh(combined).valid, true);
  assert.equal(combined.vertices.length, 482);
  assert.equal(combined.faces.length, 960);
});

test("Sphere diameter editing rejects a different primitive and unsafe values", () => {
  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), {
    id: "sphere", name: "Sphere", kind: "primitive", primitiveShape: "Sphere"
  });
  const box = createMeshObject(createPrimitiveMesh("Box"), {
    id: "box", name: "Box", kind: "primitive", primitiveShape: "Box"
  });
  assert.equal(getSphereDimensions(box), null);
  assert.throws(() => setSphereDimensions([box], box.id, [20, 20, 20]), /select a Sphere/i);
  for (const values of [[0, 20, 20], [1000.5, 20, 20], [20, Infinity, 20]]) {
    assert.throws(() => setSphereDimensions([sphere], sphere.id, values), /between 0\.5 and 1000 mm/i);
  }
});

test("Cylinder has a dense capped mesh with editable diameter and height", () => {
  const cylinder = createMeshObject(createPrimitiveMesh("Cylinder"), {
    id: "cylinder", name: "Cylinder", kind: "primitive", primitiveShape: "Cylinder"
  });
  cylinder.transform.scale = [2, 1, 0.5];
  assert.equal(cylinder.mesh.vertices.length, 96);
  assert.equal(cylinder.mesh.faces.length, 50);
  assert.deepEqual(getCylinderDimensions(cylinder), [40, 20, 10]);

  const resized = setCylinderDimensions([cylinder], cylinder.id, [50, 30, 15]);
  assert.deepEqual(getCylinderDimensions(resized[0]), [50, 30, 15]);
  assert.deepEqual(getCylinderDimensions(cylinder), [40, 20, 10], "the input cylinder remains unchanged");
  const combined = combineMeshObjects(resized);
  assert.equal(combined.faces.length, 188, "side quads and both caps triangulate into solid geometry");
  assert.equal(validateClosedMesh(combined).valid, true);

  const exportedFaces = exportObjFromObjects(resized).split(/\r?\n/).filter(line => line.startsWith("f "));
  assert.equal(exportedFaces.length, 50);
  assert.equal(exportedFaces.filter(line => line.split(/\s+/).length === 49).length, 2, "OBJ retains both n-gon caps");
  assert.ok(exportedFaces.every(line => line.split(/\s+/).slice(1).every(token => {
    const index = Number(token);
    return Number.isSafeInteger(index) && index >= 1 && index <= 96;
  })), "exported face indexes stay inside the cylinder's vertex array");
});

test("Cylinder dimensions reject another primitive and unsafe millimeter values", () => {
  const cylinder = createMeshObject(createPrimitiveMesh("Cylinder"), {
    id: "cylinder", name: "Cylinder", kind: "primitive", primitiveShape: "Cylinder"
  });
  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), {
    id: "sphere", name: "Sphere", kind: "primitive", primitiveShape: "Sphere"
  });
  assert.equal(getCylinderDimensions(sphere), null);
  assert.throws(() => setCylinderDimensions([sphere], sphere.id, [20, 20, 20]), /select a Cylinder/i);
  for (const values of [[0, 20, 20], [20, 1000.5, 20], [20, 20, Infinity]]) {
    assert.throws(() => setCylinderDimensions([cylinder], cylinder.id, values), /between 0\.5 and 1000 mm/i);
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

test("visible object picking selects the front part and drag movement respects the view plane", () => {
  const back = createMeshObject(createPrimitiveMesh("Box"), { id: "back", name: "Back" });
  back.transform.position = [0, 0, -2];
  const front = createMeshObject(createPrimitiveMesh("Box"), { id: "front", name: "Front" });
  front.transform.position = [0, 0, 2];
  const objects = [back, front];
  const hit = pickMeshObject(objects, { rx: 0, ry: 0, rz: 0, zoom: 1 }, 200, 100, 100, 50);
  assert.equal(hit?.objectId, "front");
  assert.equal(pickMeshObject(objects, { zoom: 1 }, 200, 100, -10, -10), null);

  const context = createMeshObjectDragContext([front], front.id, { rx: 0, ry: 0, rz: 0, zoom: 1 }, 200, 100, 100, 50);
  const moved = moveMeshObjectInView([front], context, 110, 45, 200, 100);
  assert.ok(Math.abs(moved[0].transform.position[0] - 2.4242424242) < 1e-8);
  assert.ok(Math.abs(moved[0].transform.position[1] - 1.2121212121) < 1e-8);
  assert.deepEqual(front.transform.position, [0, 0, 2], "dragging leaves the source object unchanged");
});

test("view-plane object movement follows camera rotation and respects transform bounds", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "rotated", name: "Rotated" });
  const camera = { rx: 0, ry: 0, rz: Math.PI / 2, zoom: 1 };
  const context = createMeshObjectDragContext([object], object.id, camera, 200, 200, 100, 100);
  const moved = moveMeshObjectInView([object], context, 110, 100, 200, 200)[0];
  assert.ok(Math.abs(moved.transform.position[0]) < 1e-8);
  assert.ok(moved.transform.position[1] < 0);

  const edge = createMeshObject(createPrimitiveMesh("Box"), { id: "edge", name: "Edge" });
  edge.transform.position = [1000, 0, 0];
  const edgeContext = createMeshObjectDragContext([edge], edge.id, { zoom: 1 }, 200, 200, 100, 100);
  assert.throws(() => moveMeshObjectInView([edge], edgeContext, 120, 100, 200, 200), /editor limits/i);
  assert.deepEqual(edge.transform.position, [1000, 0, 0]);
});

test("plane cuts produce two separately printable closed parts on all axes", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), {
    id: "cut-source", name: "Print body", kind: "primitive", primitiveShape: "Box",
    material: { name: "Blue", baseColorFactor: [0.2, 0.4, 0.8, 1] }
  });
  for (const [index, axis] of ["x", "y", "z"].entries()) {
    const result = splitMeshObjectAtPlane([source], source.id, {
      axis, offset: 0, gap: 4, negativeId: "negative-" + index, positiveId: "positive-" + index
    });
    assert.equal(result.objects.length, 2);
    assert.deepEqual(result.objects.map(object => object.id), [result.negativeId, result.positiveId]);
    for (const object of result.objects) {
      assert.equal(validateClosedMesh(combineMeshObjects([object])).valid, true);
      assert.equal(object.material.name, "Blue");
      assert.ok(object.mesh.faces.length >= 4);
    }
    assert.equal(validateClosedMesh(combineMeshObjects(result.objects)).valid, true);
  }
  assert.deepEqual(source.transform.position, [0, 0, 0]);

  const transformed = createMeshObject(createPrimitiveMesh("Box"), { id: "rotated-cut", name: "Rotated cut" });
  transformed.transform.position = [5, 6, 7];
  transformed.transform.rotation = [0, 0, 90];
  transformed.transform.scale = [2, 1, 1];
  const moved = splitMeshObjectAtPlane([transformed], transformed.id, {
    axis: "x", offset: 0, gap: 4, negativeId: "rotated-a", positiveId: "rotated-b"
  });
  assert.deepEqual(moved.objects.map(object => object.transform.position), [[5, 2, 7], [5, 10, 7]]);
});

test("custom oblique plane cuts produce capped printable pieces", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), { id: "oblique-source", name: "Angled print body" });
  const normal = [1, 2, 3];
  const range = getMeshPlaneBounds(source.mesh, normal);
  assert.ok(range.minimum < -15.9 && range.maximum > 15.9);
  const result = splitMeshObjectAtPlane([source], source.id, {
    axis: "custom", normal, offset: 1.5, gap: 4, negativeId: "oblique-a", positiveId: "oblique-b"
  });
  assert.equal(result.cutAxis, "custom");
  assert.ok(Math.abs(Math.hypot(...result.cutNormal) - 1) < 1e-12);
  for (const object of result.objects) assert.equal(validateClosedMesh(combineMeshObjects([object])).valid, true);
  assert.equal(validateClosedMesh(combineMeshObjects(result.objects)).valid, true);
  const displacement = result.objects[1].transform.position.map((value, index) => value - result.objects[0].transform.position[index]);
  for (let index = 0; index < 3; index++) assert.ok(Math.abs(displacement[index] - result.cutNormal[index] * 4) < 1e-9);
  assert.throws(() => splitMeshObjectAtPlane([source], source.id, {
    axis: "custom", normal: [0, 0, 0], offset: 1.5, negativeId: "zero-a", positiveId: "zero-b"
  }), /normal cannot be zero/i);
});

test("multi-part printable cuts validate every piece and preserve painted faces", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), {
    id: "multi-source", name: "Painted body",
    material: { baseColorFactor: [0.2, 0.2, 0.2, 1], faceColors: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1]] }
  });
  let nextId = 0;
  const result = splitMeshObjectIntoEqualParts([source], source.id, {
    axis: "z", normal: [0, 0, 1], firstOffset: -3.25, parts: 3, gap: 0,
    createId: () => "multi-piece-" + nextId++
  });
  assert.equal(result.objects.length, 3);
  assert.equal(result.partIds.length, 3);
  assert.deepEqual(result.objects.map(object => object.name), ["Painted body · 1", "Painted body · 2", "Painted body · 3"]);
  for (const object of result.objects) {
    assert.equal(validateClosedMesh(combineMeshObjects([object])).valid, true);
    assert.equal(object.material.faceColors.length, object.mesh.faces.length);
  }
  assert.deepEqual(source.transform.position, [0, 0, 0]);
  assert.throws(() => splitMeshObjectIntoEqualParts([source], source.id, {
    parts: 13, createId: () => "unused"
  }), /between 2 and 12/i);
});

test("Boolean union, subtraction, and intersection produce closed editable solids", () => {
  const target = createMeshObject(createPrimitiveMesh("Box"), {
    id: "boolean-target", name: "Target",
    material: { name: "Target red", baseColorFactor: [0.9, 0.1, 0.1, 1] }
  });
  const tool = createMeshObject(createPrimitiveMesh("Box"), {
    id: "boolean-tool", name: "Tool",
    material: { name: "Tool blue", baseColorFactor: [0.1, 0.1, 0.9, 1] }
  });
  tool.transform.position = [10, 0, 0];
  const scene = [target, tool];
  const expectedVolume = { union: 12000, subtract: 4000, intersect: 4000 };
  for (const operation of Object.keys(expectedVolume)) {
    const result = applyMeshBoolean(scene, target.id, tool.id, operation);
    assert.equal(result.length, 1);
    const object = result[0];
    assert.equal(object.id, target.id);
    assert.equal(validateClosedMesh(combineMeshObjects([object])).valid, true);
    assert.equal(object.material.faceColors.length, object.mesh.faces.length);
    const report = inspectMeshForPrint(result, object.id);
    assert.equal(report.valid, true);
    assert.ok(Math.abs(report.volumeMm3 - expectedVolume[operation]) < 1e-4);
    if (operation === "union") {
      const colors = new Set(object.material.faceColors.map(color => color.join(",")));
      assert.ok(colors.has("0.9,0.1,0.1"));
      assert.ok(colors.has("0.1,0.1,0.9"));
    }
  }
  assert.equal(target.transform.position[0], 0);
  assert.equal(tool.transform.position[0], 10);
  assert.throws(() => applyMeshBoolean(scene, target.id, tool.id, "invalid"), /choose union, subtract, or intersect/i);
});

test("Boolean operations preserve solid volume across translated and rotated inputs", () => {
  for (const transform of [
    { position: [9.3, 1.7, -2.4], rotation: [0, 0, 0] },
    { position: [9.3, 1.7, -2.4], rotation: [8, 0.5, 0] }
  ]) {
    const target = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-world-a", name: "A" });
    const tool = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-world-b", name: "B" });
    tool.transform.position = [...transform.position];
    tool.transform.rotation = [...transform.rotation];
    const before = structuredClone([target.mesh, target.transform, tool.mesh, tool.transform]);
    const volumes = {};
    for (const operation of ["union", "subtract", "intersect"]) {
      const output = applyMeshBoolean([target, tool], target.id, tool.id, operation);
      const result = output[0];
      assert.equal(validateClosedMesh(combineMeshObjects([result])).valid, true);
      assert.equal(result.material.faceColors.length, result.mesh.faces.length);
      volumes[operation] = inspectMeshForPrint(output, result.id).volumeMm3;
    }
    assert.ok(Math.abs(volumes.union + volumes.intersect - 16000) < 1e-4);
    assert.ok(Math.abs(volumes.subtract + volumes.intersect - 8000) < 1e-4);
    assert.deepEqual([target.mesh, target.transform, tool.mesh, tool.transform], before);
  }
});

test("Boolean operations handle containment and reject empty or open results", () => {
  const target = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-contained-a", name: "A" });
  const contained = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-contained-b", name: "B" });
  contained.transform.scale = [0.5, 0.5, 0.5];
  const expected = { union: 8000, subtract: 7000, intersect: 1000 };
  for (const operation of Object.keys(expected)) {
    const output = applyMeshBoolean([target, contained], target.id, contained.id, operation);
    assert.equal(validateClosedMesh(combineMeshObjects(output)).valid, true);
    assert.ok(Math.abs(inspectMeshForPrint(output, target.id).volumeMm3 - expected[operation]) < 1e-4);
  }

  const distant = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-far", name: "Far" });
  distant.transform.position = [40, 0, 0];
  assert.ok(Math.abs(inspectMeshForPrint(applyMeshBoolean([target, distant], target.id, distant.id, "union"), target.id).volumeMm3 - 16000) < 1e-4);
  assert.ok(Math.abs(inspectMeshForPrint(applyMeshBoolean([target, distant], target.id, distant.id, "subtract"), target.id).volumeMm3 - 8000) < 1e-4);
  assert.throws(() => applyMeshBoolean([target, distant], target.id, distant.id, "intersect"), /no overlapping printable volume/i);

  const open = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-open", name: "Open" });
  open.mesh.faces = open.mesh.faces.slice(1);
  assert.throws(() => applyMeshBoolean([target, open], target.id, open.id, "union"), /repair both parts/i);
});

test("Boolean operations keep a dense sphere mesh closed for image-model editing", () => {
  const target = createMeshObject(createPrimitiveMesh("Sphere"), { id: "boolean-sphere", name: "Image mesh" });
  const tool = createMeshObject(createPrimitiveMesh("Box"), { id: "boolean-sphere-tool", name: "Cutter" });
  tool.transform.position = [5, 0, 0];
  tool.transform.scale = [0.5, 1, 1];
  const sourceVolume = inspectMeshForPrint([target], target.id).volumeMm3;
  const toolVolume = inspectMeshForPrint([tool], tool.id).volumeMm3;
  const volumes = {};
  for (const operation of ["union", "subtract", "intersect"]) {
    const output = applyMeshBoolean([target, tool], target.id, tool.id, operation);
    assert.equal(validateClosedMesh(combineMeshObjects(output)).valid, true);
    volumes[operation] = inspectMeshForPrint(output, target.id).volumeMm3;
  }
  assert.ok(Math.abs(volumes.subtract + volumes.intersect - sourceVolume) < 1e-4);
  assert.ok(Math.abs(volumes.union + volumes.intersect - sourceVolume - toolVolume) < 1e-4);
});

test("plane cuts cap a dense triangle mesh and reject unsafe or unsupported cuts", () => {
  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), { id: "sphere-cut", name: "Sphere" });
  const split = splitMeshObjectAtPlane([sphere], sphere.id, {
    axis: "x", offset: 0.25, gap: 2, negativeId: "sphere-a", positiveId: "sphere-b"
  });
  for (const object of split.objects) assert.equal(validateClosedMesh(combineMeshObjects([object])).valid, true);

  assert.throws(() => splitMeshObjectAtPlane([sphere], sphere.id, {
    axis: "x", offset: 10, negativeId: "bad-a", positiveId: "bad-b"
  }), /strictly inside/i);
  assert.throws(() => splitMeshObjectAtPlane([sphere], sphere.id, {
    axis: "x", offset: 0, negativeId: "bad-a", positiveId: "bad-b"
  }), /existing vertex/i);
  assert.throws(() => splitMeshObjectAtPlane([sphere], sphere.id, {
    axis: "q", offset: 0.25, negativeId: "bad-a", positiveId: "bad-b"
  }), /choose X, Y, or Z/i);
  assert.equal(sphere.mesh.faces.length, 960, "failed cuts leave the source mesh untouched");

  const corners = [[-8, -8], [8, -8], [8, 8], [-8, 8]];
  const vertices = [
    ...corners.map(([x, y]) => [x, y, -10]),
    ...corners.map(([x, y]) => [x, y, 10]),
    ...corners.map(([x, y]) => [x * 0.5, y * 0.5, -10]),
    ...corners.map(([x, y]) => [x * 0.5, y * 0.5, 10])
  ];
  const faces = [];
  for (let index = 0; index < 4; index++) {
    const next = (index + 1) % 4;
    faces.push([index, next, 4 + next, 4 + index]);
    faces.push([8 + index, 12 + index, 12 + next, 8 + next]);
    faces.push([4 + index, 4 + next, 12 + next, 12 + index]);
    faces.push([index, 8 + index, 8 + next, next]);
  }
  const hollow = createMeshObject({ vertices, faces }, { id: "hollow", name: "Hollow tube" });
  assert.equal(validateClosedMesh(combineMeshObjects([hollow])).valid, true);
  assert.throws(() => splitMeshObjectAtPlane([hollow], hollow.id, {
    axis: "z", offset: 0, negativeId: "hollow-a", positiveId: "hollow-b"
  }), /hollow or nested cross-sections/i);
});

test("mesh axis bounds handle the editor's large vertex limit without argument overflow", () => {
  const mesh = createPrimitiveMesh("Box");
  mesh.vertices = mesh.vertices.concat(Array.from({ length: 140_000 }, () => [0.3, 0, 0]));
  assert.deepEqual(getMeshAxisBounds(mesh, "x"), { minimum: -10, maximum: 10 });
  assert.throws(() => getMeshAxisBounds(mesh, "q"), /choose X, Y, or Z/i);
});

test("part color editing changes only that object's material and preserves alpha", () => {
  const first = createMeshObject(createPrimitiveMesh("Box"), {
    id: "orange-part", name: "Orange part", material: { baseColorFactor: [0.1, 0.2, 0.3, 0.6], roughnessFactor: 0.4 }
  });
  const second = createMeshObject(createPrimitiveMesh("Box"), { id: "other-part", name: "Other part" });
  const originalVertices = first.mesh.vertices.map(vertex => [...vertex]);
  const edited = setMeshObjectColor([first, second], first.id, "#ff8000");
  assert.deepEqual(edited[0].material.baseColorFactor, [1, 128 / 255, 0, 0.6]);
  assert.equal(edited[0].material.roughnessFactor, 0.4);
  assert.deepEqual(first.mesh.vertices, originalVertices);
  assert.equal(first.material.baseColorFactor[0], 0.1, "the source material is not mutated");
  assert.deepEqual(edited[1].material, second.material, "other parts keep their original material");
  assert.throws(() => setMeshObjectColor([first], first.id, "red"), /six-digit HTML color/i);
  assert.throws(() => setMeshObjectColor([first], "missing", "#ffffff"), /select a mesh part/i);
});

test("surface painting changes selected faces only and feeds the solid preview colors", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), {
    id: "painted-surface", name: "Painted surface", material: { baseColorFactor: [0.1, 0.2, 0.3, 0.8] }
  });
  const painted = setMeshFaceColors([object], object.id, [0, 0, 2], "#ff8000")[0];
  assert.deepEqual(painted.material.faceColors[0], [1, 128 / 255, 0]);
  assert.deepEqual(painted.material.faceColors[2], [1, 128 / 255, 0]);
  assert.deepEqual(painted.material.faceColors[1], [0.1, 0.2, 0.3]);
  assert.equal(object.material.faceColors, null, "the source object is not mutated");
  const preview = combineMeshObjects([painted]);
  assert.deepEqual(preview.faceColors.slice(0, 2), [[1, 128 / 255, 0], [1, 128 / 255, 0]]);
  assert.deepEqual(preview.faceColors.slice(2, 4), [[0.1, 0.2, 0.3], [0.1, 0.2, 0.3]]);
  assert.throws(() => setMeshFaceColors([object], object.id, [999], "#ffffff"), /valid mesh faces/i);
  assert.throws(() => setMeshFaceColors([object], object.id, [0], "orange"), /six-digit HTML color/i);
});

test("OBJ plus MTL package exports a separate flat color for each part", () => {
  const first = createMeshObject(createPrimitiveMesh("Box"), {
    id: "colored-one", name: "Colored one", material: { baseColorFactor: [1, 0.5, 0, 1] }
  });
  const second = createMeshObject(createPrimitiveMesh("Box"), {
    id: "colored-two", name: "Colored two", material: { baseColorFactor: [0, 0.25, 1, 0.75] }
  });
  const pack = exportObjMtlPackage([first, second]);
  assert.equal(pack.materialLibraryName, "abshdy-scene.mtl");
  assert.match(pack.obj, /mtllib abshdy-scene\.mtl/);
  assert.match(pack.obj, /usemtl part_1_colored-one/);
  assert.match(pack.obj, /usemtl part_2_colored-two/);
  assert.match(pack.mtl, /newmtl part_1_colored-one[\s\S]*Kd 1\.00000 0\.50000 0\.00000[\s\S]*d 1\.00000/);
  assert.match(pack.mtl, /newmtl part_2_colored-two[\s\S]*Kd 0\.00000 0\.25000 1\.00000[\s\S]*d 0\.75000/);
});

test("OBJ plus MTL package preserves painted surface colors by face", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), {
    id: "painted-surface", name: "Painted surface", material: { baseColorFactor: [0.2, 0.3, 0.4, 1] }
  });
  const painted = setMeshFaceColors([object], object.id, [0], "#ff0000");
  const pack = exportObjMtlPackage(painted);
  assert.match(pack.obj, /usemtl part_1_painted-surface_surface_1[\s\S]*f /);
  assert.match(pack.mtl, /newmtl part_1_painted-surface_surface_1[\s\S]*Kd 1\.00000 0\.00000 0\.00000/);
  assert.match(pack.mtl, /newmtl part_1_painted-surface[\s\S]*Kd 0\.20000 0\.30000 0\.40000/);
});

test("3MF export packages separate printable parts, transforms, and surface colors", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), {
    id: "body", name: "Main <body>", material: { baseColorFactor: [0.3, 0.91, 0.83, 1] }
  });
  source.transform.position = [12, 0, 0];
  const first = setMeshFaceColors([source], source.id, [0], "#ff0000")[0];
  const second = createMeshObject(createPrimitiveMesh("Box"), {
    id: "accent", name: "Blue accent", material: { baseColorFactor: [0, 0.25, 1, 0.75] }
  });
  second.transform.position = [-30, 0, 0];

  const archive = exportThreeMfPackage([first, second]);
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  const entries = new Map();
  const checksum = bytes => {
    let crc = 0xFFFFFFFF;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  };
  let offset = 0;
  while (offset + 4 <= archive.length && view.getUint32(offset, true) === 0x04034B50) {
    assert.equal(view.getUint16(offset + 8, true), 0, "entries use the ZIP store method");
    const expectedCrc = view.getUint32(offset + 14, true);
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = new TextDecoder().decode(archive.subarray(nameStart, nameStart + nameLength));
    const data = archive.subarray(dataStart, dataStart + size);
    assert.equal(checksum(data), expectedCrc, `${name} has a valid ZIP checksum`);
    entries.set(name, new TextDecoder().decode(data));
    offset = dataStart + size;
  }
  assert.equal(view.getUint32(archive.length - 22, true), 0x06054B50, "ZIP has an end record");
  assert.equal(view.getUint16(archive.length - 14, true), 3, "all three package entries are indexed");
  assert.deepEqual([...entries.keys()], ["[Content_Types].xml", "_rels/.rels", "3D/3dmodel.model"]);

  const model = entries.get("3D/3dmodel.model");
  assert.match(model, /unit="millimeter"/);
  assert.match(model, /name="Main &lt;body&gt;"/);
  assert.equal((model.match(/<object\b/g) || []).length, 2, "each scene part remains a separate object");
  assert.equal((model.match(/<item\b/g) || []).length, 2, "each separate object is placed in the build");
  assert.equal((model.match(/<triangle\b/g) || []).length, 24, "each box is triangulated for 3MF");
  assert.match(model, /color="#FF0000FF"/);
  assert.match(model, /color="#0040FFBF"/);

  const firstObject = model.match(/<object id="2"[\s\S]*?<\/object>/)?.[0];
  const exportedVertex = firstObject?.match(/<vertex x="([^\"]+)" y="([^\"]+)" z="([^\"]+)"\/>/);
  const worldVertex = combineMeshObjects([first]).vertices[0];
  assert.ok(exportedVertex, "the first transformed vertex is present");
  assert.deepEqual(exportedVertex.slice(1).map(Number), worldVertex.map(value => Math.round(value * 1e6) / 1e6));
});

test("3MF export refuses an open mesh and an empty scene", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), { id: "open", name: "Open box" });
  const open = deleteMeshTriangles([source], source.id, [{ faceIndex: 0, triangleIndex: 0 }]);
  assert.throws(() => exportThreeMfPackage(open), /closed/i);
  assert.throws(() => exportThreeMfPackage([]), /between 1 and 64/i);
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

test("OBJ export round-trips millimeter axes and independent 1-based face indexes", () => {
  let box = createMeshObject(createPrimitiveMesh("Box"), {
    id: "axis-box", name: "Axis box", kind: "primitive", primitiveShape: "Box"
  });
  box = setBoxDimensions([box], box.id, [10, 20, 30])[0];
  box.transform.position = [17, -23, 31];
  const cylinder = createMeshObject(createPrimitiveMesh("Cylinder"), {
    id: "offset-cylinder", name: "Tilted cylinder", kind: "primitive", primitiveShape: "Cylinder"
  });
  cylinder.transform.position = [-70, 9, 4];
  cylinder.transform.rotation = [15, 32, 47];
  cylinder.transform.scale = [1.2, 0.8, 1.5];
  const objects = [box, cylinder];
  const text = exportObjFromObjects(objects);
  assert.match(text, /^# Abshdy editable 3D scene\n# Units: mm \(all exported vertices\)/);

  const vertices = [];
  const groups = [];
  let group = null;
  for (const line of text.split(/\r?\n/)) {
    const fields = line.trim().split(/\s+/);
    if (fields[0] === "o") {
      if (group) group.vertexEnd = vertices.length;
      group = { name: fields.slice(1).join(" "), vertexStart: vertices.length, polygons: [] };
      groups.push(group);
    } else if (fields[0] === "v") {
      const vertex = fields.slice(1).map(Number);
      assert.equal(vertex.length, 3);
      assert.ok(vertex.every(Number.isFinite));
      vertices.push(vertex);
    } else if (fields[0] === "f") {
      assert.ok(group, "every face belongs to an OBJ object");
      const polygon = fields.slice(1).map(token => {
        assert.match(token, /^[1-9]\d*$/, "exported face references are positive integer indexes");
        const index = Number(token) - 1;
        assert.ok(index >= group.vertexStart && index < vertices.length,
          "face references stay inside the current object's already written vertices");
        return index;
      });
      assert.ok(polygon.length >= 3);
      group.polygons.push(polygon);
    }
  }
  if (group) group.vertexEnd = vertices.length;

  assert.deepEqual(groups.map(item => item.name), ["Axis_box", "Tilted_cylinder"]);
  assert.equal(groups.length, objects.length);
  assert.equal(groups[0].vertexStart, 0);
  assert.equal(groups[0].vertexEnd, box.mesh.vertices.length);
  assert.equal(groups[1].vertexStart, box.mesh.vertices.length, "second object vertices follow the first object");
  assert.equal(groups[1].vertexEnd, vertices.length);
  assert.equal(vertices.length, objects.reduce((sum, item) => sum + item.mesh.vertices.length, 0));

  const boxVertices = vertices.slice(groups[0].vertexStart, groups[0].vertexEnd);
  const dimensions = [0, 1, 2].map(axis =>
    Math.max(...boxVertices.map(vertex => vertex[axis])) - Math.min(...boxVertices.map(vertex => vertex[axis])));
  const center = [0, 1, 2].map(axis =>
    (Math.max(...boxVertices.map(vertex => vertex[axis])) + Math.min(...boxVertices.map(vertex => vertex[axis]))) / 2);
  assert.deepEqual(dimensions, [10, 20, 30], "X/Y/Z are exported without axis swaps and in millimeters");
  assert.deepEqual(center, [17, -23, 31], "the exported object retains its world position on each axis");

  const actualTriangles = groups.flatMap(item => item.polygons.flatMap(polygon =>
    Array.from({ length: polygon.length - 2 }, (_, index) => [polygon[0], polygon[index + 1], polygon[index + 2]])));
  const expectedTriangles = [];
  let offset = 0;
  for (const object of objects) {
    for (const face of object.mesh.faces) {
      for (let index = 1; index < face.length - 1; index++) {
        expectedTriangles.push([face[0] + offset, face[index] + offset, face[index + 1] + offset]);
      }
    }
    offset += object.mesh.vertices.length;
  }
  assert.deepEqual(actualTriangles, expectedTriangles, "OBJ polygon indexes map back to the original mesh topology");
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

test("surface subdivision adds shared vertices and keeps the model watertight", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const refined = subdivideMeshObject([object], object.id, 2);
  assert.equal(refined[0].mesh.faces.length, 192);
  assert.equal(refined[0].mesh.vertices.length, 98);
  assert.equal(validateClosedMesh(combineMeshObjects(refined)).valid, true);
  assert.equal(object.mesh.vertices.length, 8, "refining a model must leave the source scene untouched");
  assert.throws(() => subdivideMeshObject(refined, object.id, 4), /one to three/i);
});

test("surface ray picking selects the visible face rather than a projected back face", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const hit = pickMeshSurface([object], object.id, null, 100, 100, 50, 50);
  assert.ok(hit);
  assert.ok(hit.point[2] > 9.9, "the visible front side is at positive Z");
  assert.equal(Math.hypot(...hit.normal).toFixed(8), "1.00000000");
});

test("surface selection projects visible triangle coordinates for the canvas overlay", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const projected = projectMeshTriangles([object], object.id, null, 900, 560, [{ faceIndex: 0, triangleIndex: 0 }]);
  assert.equal(projected.length, 1);
  assert.equal(projected[0].points.length, 3);
  assert.ok(projected[0].points.flat().every(Number.isFinite));
  assert.ok(projected[0].points.flat().every(value => value >= 0 && value <= 900));
  assert.throws(() => projectMeshTriangles([object], object.id, null, 0, 560, []), /projection/i);
  assert.throws(() => projectMeshTriangles([object], object.id, null, 900, 560, [{ faceIndex: 99, triangleIndex: 0 }]), /no longer exists/i);
});

test("raise, lower, and smooth brushes change the mesh surface locally", () => {
  const original = createMeshObject(createPrimitiveMesh("Sphere"), { id: "shape", name: "Sphere" });
  const [detailed] = subdivideMeshObject([original], original.id, 1);
  const before = detailed.mesh.vertices.map(vertex => vertex.slice());
  const hit = pickMeshSurface([detailed], detailed.id, null, 100, 100, 50, 50);
  assert.ok(hit);
  const raise = createMeshBrushContext([detailed], detailed.id, null, 100, 100, 50, 50, 8, "raise");
  const raised = applyMeshBrush([detailed], raise, 20, 1.5);
  assert.notDeepEqual(raised[0].mesh.vertices, before);
  assert.ok(raised[0].mesh.vertices.some((vertex, index) => vertex.some((value, axis) => Math.abs(value - before[index][axis]) > 1e-6)));

  const lower = createMeshBrushContext([detailed], detailed.id, null, 100, 100, 50, 50, 8, "lower");
  const lowered = applyMeshBrush([detailed], lower, 20, 1.5);
  const raiseIndex = raise.affected[0].index;
  const lowerIndex = lower.affected[0].index;
  assert.ok(raised[0].mesh.vertices[raiseIndex][2] > before[raiseIndex][2]);
  assert.ok(lowered[0].mesh.vertices[lowerIndex][2] < before[lowerIndex][2]);

  const smooth = createMeshBrushContext([detailed], detailed.id, null, 100, 100, 50, 50, 8, "smooth");
  const smoothed = applyMeshBrush([detailed], smooth, 20, 1);
  assert.notDeepEqual(smoothed[0].mesh.vertices, before);
  assert.deepEqual(smoothed[0].mesh.faces, detailed.mesh.faces);
  const coarse = createMeshObject(createPrimitiveMesh("Box"), { id: "coarse", name: "Coarse box" });
  assert.throws(() => createMeshBrushContext([coarse], coarse.id, null, 100, 100, 50, 50, 2, "raise"), /add surface detail/i);
});

test("removing a selected mesh face changes the actual exported surface", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const refined = subdivideMeshObject([object], object.id, 1);
  const before = exportObjFromObjects(refined);
  const edited = deleteMeshFace(refined, object.id, 3, 0);
  assert.equal(edited[0].mesh.faces.length, refined[0].mesh.faces.length - 1);
  assert.notEqual(exportObjFromObjects(edited), before);
  assert.equal(validateClosedMesh(combineMeshObjects(edited)).valid, false, "face removal opens a hole in the solid");
  assert.throws(() => deleteMeshFace(refined, object.id, -1), /surface triangle/i);

  const coarse = deleteMeshFace([object], object.id, 0, 0);
  const originalTriangleCount = object.mesh.faces.reduce((sum, face) => sum + face.length - 2, 0);
  const remainingTriangleCount = coarse[0].mesh.faces.reduce((sum, face) => sum + face.length - 2, 0);
  assert.equal(remainingTriangleCount, originalTriangleCount - 1, "only the picked triangle is removed from an unrefined polygon");
});

test("deleting a swept surface region removes all picked triangles in one mesh edit", () => {
  const original = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const [refined] = subdivideMeshObject([original], original.id, 1);
  const before = exportObjFromObjects([refined]);
  const edited = deleteMeshTriangles([refined], refined.id, [
    { faceIndex: 0, triangleIndex: 0 },
    { faceIndex: 3, triangleIndex: 0 },
    { faceIndex: 3, triangleIndex: 0 }
  ]);
  assert.equal(edited[0].mesh.faces.length, refined.mesh.faces.length - 2, "duplicate selections are removed once");
  assert.notEqual(exportObjFromObjects(edited), before);
  assert.equal(validateClosedMesh(combineMeshObjects(edited)).valid, false, "removing a region leaves a hole that blocks STL export");
  assert.equal(refined.mesh.faces.length, 48, "the source mesh remains unchanged");
  assert.throws(() => deleteMeshTriangles([refined], refined.id, []), /select one or more/i);
  assert.throws(() => deleteMeshTriangles([refined], refined.id, [{ faceIndex: -1, triangleIndex: 0 }]), /no longer exists/i);
});

test("repairMeshHoles caps simple planar openings and keeps per-face colors aligned", () => {
  const source = createMeshObject(createPrimitiveMesh("Box"), {
    id: "repair", name: "Repairable box",
    material: {
      baseColorFactor: [0.15, 0.25, 0.35, 1],
      faceColors: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1]]
    }
  });
  const openedTriangle = deleteMeshTriangles([source], source.id, [{ faceIndex: 0, triangleIndex: 0 }]);
  assert.equal(validateClosedMesh(combineMeshObjects(openedTriangle)).valid, false);
  const repairedTriangle = repairMeshHoles(openedTriangle, source.id);
  assert.equal(validateClosedMesh(combineMeshObjects(repairedTriangle)).valid, true);
  assert.equal(repairedTriangle[0].mesh.faces.length, 12, "the missing triangle is capped");
  assert.equal(repairedTriangle[0].material.faceColors.length, repairedTriangle[0].mesh.faces.length);
  assert.deepEqual(repairedTriangle[0].material.faceColors.at(-1), [0.15, 0.25, 0.35], "caps use the base material color");
  assert.notEqual(repairedTriangle[0].mesh, openedTriangle[0].mesh, "repair returns a copied mesh");
  assert.equal(validateClosedMesh(combineMeshObjects([source])).valid, true, "the original scene stays untouched");

  const openedQuad = deleteMeshTriangles([source], source.id, [
    { faceIndex: 0, triangleIndex: 0 }, { faceIndex: 0, triangleIndex: 1 }
  ]);
  const repairedQuad = repairMeshHoles(openedQuad, source.id);
  assert.equal(validateClosedMesh(combineMeshObjects(repairedQuad)).valid, true);
  assert.equal(repairedQuad[0].mesh.faces.length, 12, "the square opening is triangulated into a cap");
  assert.equal(repairedQuad[0].material.faceColors.length, repairedQuad[0].mesh.faces.length);
  assert.throws(() => repairMeshHoles([source], source.id), /no open boundaries/i);

  const sphere = createMeshObject(createPrimitiveMesh("Sphere"), { id: "curved-repair" });
  const curvedOpening = deleteMeshTriangles([sphere], sphere.id, [
    { faceIndex: 0, triangleIndex: 0 }, { faceIndex: 1, triangleIndex: 0 }
  ]);
  assert.throws(() => repairMeshHoles(curvedOpening, sphere.id), /flat hole boundaries/i);
  assert.equal(validateClosedMesh(combineMeshObjects([sphere])).valid, true, "a rejected curved opening leaves its source untouched");
});

test("extruding a selected surface patch adds geometry and keeps a printable solid", () => {
  const original = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  const before = combineMeshObjects([original]);
  const edited = extrudeMeshTriangles([original], original.id, [
    { faceIndex: 1, triangleIndex: 0 },
    { faceIndex: 1, triangleIndex: 1 },
    { faceIndex: 1, triangleIndex: 1 }
  ], 5);
  const after = combineMeshObjects(edited);
  const validation = validateClosedMesh(after);
  assert.equal(validation.valid, true, validation.errors?.join(" "));
  assert.ok(validation.signedVolumeMm3 > validateClosedMesh(before).signedVolumeMm3);
  assert.equal(after.vertices.length, before.vertices.length + 4, "the patch boundary gets a raised copy");
  assert.equal(after.faces.length, before.faces.length + 8, "the selected cap is replaced and each boundary wall becomes two triangles");
  assert.ok(after.vertices.some(vertex => Math.abs(vertex[2] - 15) < 1e-8));
  assert.equal(validateClosedMesh(combineMeshObjects([original])).valid, true, "the input scene is unchanged");
});

test("mesh extrusion rejects stale selections, zero height, and unsafe distances", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  assert.throws(() => extrudeMeshTriangles([object], object.id, [], 5), /select one or more/i);
  assert.throws(() => extrudeMeshTriangles([object], object.id, [{ faceIndex: -1, triangleIndex: 0 }], 5), /no longer exists/i);
  assert.throws(() => extrudeMeshTriangles([object], object.id, [{ faceIndex: 1, triangleIndex: 0 }], 0), /between 0\.5 and 100/i);
  assert.throws(() => extrudeMeshTriangles([object], object.id, [{ faceIndex: 1, triangleIndex: 0 }], 101), /between 0\.5 and 100/i);
  let nearLimit = [object];
  for (const index of [4, 5, 6, 7]) {
    nearLimit = setMeshVertex(nearLimit, object.id, index, [
      object.mesh.vertices[index][0], object.mesh.vertices[index][1], 1000
    ]);
  }
  assert.throws(() => extrudeMeshTriangles(nearLimit, object.id, [{ faceIndex: 1, triangleIndex: 0 }], 5), /±1000 mm/i);
});

test("mesh extrusion height stays in world millimeters on rotated and scaled parts", () => {
  const object = createMeshObject(createPrimitiveMesh("Box"), { id: "shape", name: "Box" });
  object.transform.scale = [2, 1, 1];
  object.transform.rotation = [0, 0, 90];
  const edited = extrudeMeshTriangles([object], object.id, [
    { faceIndex: 5, triangleIndex: 0 }, { faceIndex: 5, triangleIndex: 1 }
  ], 5);
  const after = combineMeshObjects(edited);
  const cap = after.vertices.slice(object.mesh.vertices.length);
  assert.equal(cap.length, 4);
  assert.ok(cap.every(vertex => Math.abs(vertex[1] - 25) < 1e-8), "the rotated side moves outward by 5 world mm");
  assert.equal(validateClosedMesh(after).valid, true);
});


test("explicit whole-surface color clears imported or painted face colors", () => {
  const mesh = createPrimitiveMesh("Box");
  const material = { baseColorFactor: [0, 1, 0, 1], faceColors: mesh.faces.map(() => [1, 0, 0]) };
  const source = createMeshObject(mesh, { id: "colored", material });
  const baseChange = setMeshObjectColor([source], source.id, "#0000ff");
  assert.deepEqual(baseChange[0].material.faceColors, source.material.faceColors);

  const uniform = setMeshObjectColor(baseChange, source.id, "#0000ff", { uniform: true });
  assert.equal(uniform[0].mesh, source.mesh);
  assert.equal(uniform[0].material.faceColors, null);
  assert.ok(combineMeshObjects(uniform).faceColors.every(color => color.join(",") === "0,0,1"));
  assert.deepEqual(source.material.faceColors, material.faceColors);
});
