import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { combineMeshObjects, createMeshObject, createPrimitiveMesh } from "../web/mesh-editor.js";
import { checkBuildVolumeFit, inspectMeshForPrint, placeMeshObjectOnBuildPlate, planBuildVolumeSplit, suggestBuildVolumeOrientations } from "../web/mesh-print.js";

function worldBounds(object) {
  const mesh = combineMeshObjects([object]);
  const minimum = [Infinity, Infinity, Infinity], maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of mesh.vertices) for (let axis = 0; axis < 3; axis++) {
    minimum[axis] = Math.min(minimum[axis], vertex[axis]);
    maximum[axis] = Math.max(maximum[axis], vertex[axis]);
  }
  return { minimum, maximum };
}

test("print inspection reports world-space millimeter dimensions, triangle count, and volume", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "box", name: "Test box" });
  box.transform.scale = [2, 1, 0.5];
  box.transform.position = [15, -7, 90];

  const report = inspectMeshForPrint([box], box.id);
  assert.equal(report.valid, true);
  assert.equal(report.name, "Test box");
  assert.deepEqual(report.dimensionsMm, [40, 20, 10]);
  assert.equal(report.triangles, 12);
  assert.ok(Math.abs(report.volumeMm3 - 8000) < 1e-7);
});

test("print inspection blocks an open mesh and omits its volume", () => {
  const open = createMeshObject({
    vertices: [[0, 0, 0], [10, 0, 0], [0, 10, 0]],
    faces: [[0, 1, 2]]
  }, { id: "open", name: "Open surface" });

  const report = inspectMeshForPrint([open], open.id);
  assert.equal(report.valid, false);
  assert.equal(report.volumeMm3, null);
  assert.ok(report.errors.length > 0);
  assert.equal(report.triangles, 1);
});

test("print inspection rejects a part that no longer exists", () => {
  assert.throws(() => inspectMeshForPrint([], "missing"), /no longer in the scene/i);
});

test("printer bed fit compares a part with user-provided axis dimensions", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "box", name: "Test box" });
  const report = inspectMeshForPrint([box], box.id);
  assert.deepEqual(checkBuildVolumeFit(report, [20, 20, 20]).oversizedAxes, []);
  assert.equal(checkBuildVolumeFit(report, [20, 20, 19.99]).fits, false);
  assert.deepEqual(checkBuildVolumeFit(report, [20, 20, 19.99]).oversizedAxes, ["Z"]);
  assert.throws(() => checkBuildVolumeFit(report, [20, 0, 20]), /greater than zero/i);
  assert.throws(() => checkBuildVolumeFit(report, [20, 20]), /three printer bed dimensions/i);
});

test("printer bed suggestions find fitting 90-degree axis permutations without changing the part", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "box", name: "Test box" });
  box.transform.scale = [2, 1, 0.5];
  const report = inspectMeshForPrint([box], box.id);
  const fit = suggestBuildVolumeOrientations(report, [20, 20, 45]);
  assert.equal(fit.valid, true);
  assert.equal(fit.orientations.length, 6);
  assert.equal(fit.orientations.find(item => item.sourceAxes.join("/") === "X/Y/Z").fits, false);
  assert.ok(fit.orientations.some(item => item.sourceAxes.join("/") === "Z/Y/X" && item.fits));
  assert.ok(fit.orientations.some(item => item.sourceAxes.join("/") === "Y/Z/X" && item.fits));
  assert.deepEqual(report.dimensionsMm, [40, 20, 10]);
});

test("orientation suggestions reuse fit validation and return no options for an open mesh", () => {
  const open = createMeshObject({
    vertices: [[0, 0, 0], [10, 0, 0], [0, 10, 0]],
    faces: [[0, 1, 2]]
  }, { id: "open", name: "Open surface" });
  const report = inspectMeshForPrint([open], open.id);
  assert.deepEqual(suggestBuildVolumeOrientations(report, [20, 20, 20]), { valid: false, orientations: [] });
  assert.throws(() => suggestBuildVolumeOrientations({ valid: true, dimensionsMm: [1, 2, 3] }, [20, 0, 20]), /greater than zero/i);
});

test("placing a fitting part respects a centered bed origin and preserves its mesh", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "box", name: "Test box" });
  box.transform.position = [50, -30, 12];
  const originalVertices = box.mesh.vertices.map(vertex => vertex.slice());
  const placed = placeMeshObjectOnBuildPlate([box], box.id, [30, 30, 30], "centered")[0];
  const report = inspectMeshForPrint([placed], placed.id);
  assert.equal(report.valid, true);
  assert.deepEqual(report.dimensionsMm, [20, 20, 20]);
  assert.deepEqual(placed.transform.position, [0, 0, 10]);
  assert.deepEqual(placed.mesh.vertices, originalVertices);
  assert.deepEqual(box.transform.position, [50, -30, 12], "source scene stays unchanged");
  const bounds = worldBounds(placed);
  assert.ok(Math.abs((bounds.minimum[0] + bounds.maximum[0]) / 2) < 1e-8);
  assert.ok(Math.abs((bounds.minimum[1] + bounds.maximum[1]) / 2) < 1e-8);
  assert.ok(Math.abs(bounds.minimum[2]) < 1e-8);
});

test("placing a fitting part can use a corner origin and refuses invalid placement", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "box", name: "Test box" });
  box.transform.position = [50, -30, 12];
  const placed = placeMeshObjectOnBuildPlate([box], box.id, [30, 30, 30], "corner")[0];
  assert.deepEqual(placed.transform.position, [10, 10, 10]);
  assert.ok(worldBounds(placed).minimum.every(value => Math.abs(value) < 1e-8));
  assert.equal(placeMeshObjectOnBuildPlate([placed], placed.id, [30, 30, 30], "corner")[0], placed);
  assert.throws(() => placeMeshObjectOnBuildPlate([box], box.id, [10, 30, 30], "corner"), /does not fit/i);
  assert.throws(() => placeMeshObjectOnBuildPlate([box], box.id, [30, 30, 30], "unknown"), /centered or corner/i);
  const open = createMeshObject({ vertices: [[0, 0, 0], [10, 0, 0], [0, 10, 0]], faces: [[0, 1, 2]] }, { id: "open", name: "Open" });
  assert.throws(() => placeMeshObjectOnBuildPlate([open], open.id, [20, 20, 20]), /closed printable mesh/i);
});

test("editor exposes an optional current-orientation printer bed fit check", async () => {
  const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
  for (const axis of ["x", "y", "z"]) assert.match(page, new RegExp(`id="printer-bed-${axis}"`));
  assert.match(page, /id="selected-part-fit-report"[^>]*aria-live="polite"/);
  assert.match(app, /checkBuildVolumeFit\(report, bed\)/);
  assert.match(app, /printerFitFits:[\s\S]*printerFitTooLarge:/);
  assert.match(app, /printerFitHint:[\s\S]*current orientation|current orientation[\s\S]*printerFitHint:/i);
  assert.match(app, /suggestBuildVolumeOrientations\(report, bed\)/);
  assert.match(app, /printerFitAlternatives:[\s\S]*printerFitNoAlternative:/);
  assert.match(page, /id="selected-part-fit-orientations"[^>]*aria-live="polite"/);
  assert.match(page, /id="printer-fit-placement-controls" hidden/);
  assert.match(page, /id="printer-bed-origin"/);
  assert.match(app, /placeMeshObjectOnBuildPlate\(state\.mesh\.objects, object\.id, bed, origin\)/);
});

test("editor shows per-part print inspection and keeps STL disabled for invalid meshes", async () => {
  const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
  assert.match(page, /id="selected-part-print-report"[^>]*aria-live="polite"/);
  assert.match(page, /id="selected-part-print-note"/);
  assert.match(app, /import \{ checkBuildVolumeFit, inspectMeshForPrint, placeMeshObjectOnBuildPlate, planBuildVolumeSplit, suggestBuildVolumeOrientations \} from "\.\/mesh-print\.js"/);
  assert.match(app, /selectedPartPrintValid/);
  assert.match(app, /selectedPartPrintInvalid/);
  assert.match(app, /export-selected-stl"\)\.disabled = !report\.valid/);
  assert.match(app, /selectedPartPrintNote/);
});


test("build-volume split stages closed pieces in world millimeters for a rotated and scaled part", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "source", name: "Source" });
  box.transform = { position: [16, -5, 40], rotation: [0, 0, 90], scale: [3, 1, 0.5] };
  box.material = { baseColorFactor: [0.5, 0.5, 0.5, 1], faceColors: box.mesh.faces.map(() => [0.8, 0.1, 0.2]) };
  const other = createMeshObject(createPrimitiveMesh("Box"), { id: "other" });
  const scene = [box, other];
  const before = structuredClone(scene);
  let id = 0;
  const bed = [21, 21, 11];
  const plan = planBuildVolumeSplit(scene, box.id, bed, () => `split-${++id}`);

  assert.equal(plan.status, "ready");
  assert.equal(plan.cuts.length, 1);
  assert.equal(plan.cuts[0].axis, "Y");
  assert.equal(plan.partIds.length, 3);
  assert.ok(Math.abs(plan.cuts[0].cutPositionsMm[0] + 15) < 1e-8);
  assert.ok(Math.abs(plan.cuts[0].cutPositionsMm[1] - 5) < 1e-8);
  assert.ok(plan.reports.every(piece => piece.valid && checkBuildVolumeFit(piece, bed).fits));
  assert.ok(Math.abs(plan.reports.reduce((total, part) => total + part.volumeMm3, 0) - 12000) < 1e-6);
  assert.ok(plan.objects.find(part => part.id === plan.partIds[0]).material.faceColors.some(color => color[0] === 0.8));
  assert.equal(plan.objects.find(part => part.id === other.id), other);
  assert.deepEqual(scene, before);
});

test("build-volume split does not stage cuts for parts that fit or exceed the supported scope", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "source" });
  const open = createMeshObject({ vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], faces: [[0, 1, 2]] }, { id: "open" });
  const id = () => assert.fail("No new IDs should be allocated");
  assert.deepEqual(planBuildVolumeSplit([box], box.id, [20, 20, 20], id), { status: "fits" });
  assert.deepEqual(planBuildVolumeSplit([box], box.id, [1, 20, 20], id), { status: "piece-limit" });
  assert.deepEqual(planBuildVolumeSplit([open], open.id, [12, 12, 12], id), { status: "open" });
});

test("a part oversized on two axes produces separate closed pieces with intact volume", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "wide", name: "Wide part" });
  box.transform.scale = [3, 2.4, 0.5];
  const bed = [32, 30, 12];
  const original = inspectMeshForPrint([box], box.id);
  let id = 0;
  const plan = planBuildVolumeSplit([box], box.id, bed, () => "piece-" + (++id));
  assert.equal(plan.status, "ready");
  assert.deepEqual(new Set(plan.cuts.map(cut => cut.axis)), new Set(["X", "Y"]));
  assert.ok(plan.partIds.length >= 4 && plan.partIds.length <= 12);
  assert.ok(plan.reports.every(piece => piece.valid && checkBuildVolumeFit(piece, bed).fits));
  const sum = plan.reports.reduce((total, piece) => total + piece.volumeMm3, 0);
  assert.ok(Math.abs(sum - original.volumeMm3) < 1e-6);
  assert.equal(box.name, "Wide part");
  assert.equal(plan.objects.find(part => part.id === plan.partIds[0]).name, "Wide part · 1");
  assert.equal(plan.reports[0].name, "Wide part · 1");
});

test("a multi-axis split that would exceed the piece cap leaves the entire scene intact", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "large" });
  const scene = [box];
  const original = structuredClone(scene);
  let id = 0;
  const plan = planBuildVolumeSplit(scene, box.id, [5.25, 5.25, 20], () => "piece-" + (++id));
  assert.deepEqual(plan, { status: "piece-limit" });
  assert.deepEqual(scene, original);
});

test("all three printer axes can be cut in the same preview", () => {
  const box = createMeshObject(createPrimitiveMesh("Box"), { id: "cube" });
  let id = 0;
  const bed = [15, 15, 15];
  const plan = planBuildVolumeSplit([box], box.id, bed, () => "piece-" + (++id));
  assert.equal(plan.status, "ready");
  assert.equal(plan.partIds.length, 8);
  assert.deepEqual(new Set(plan.cuts.map(cut => cut.axis)), new Set(["X", "Y", "Z"]));
  assert.ok(plan.reports.every(part => part.valid && checkBuildVolumeFit(part, bed).fits));
});
