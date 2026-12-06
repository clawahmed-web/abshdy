import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createMeshObject, createPrimitiveMesh } from "../web/mesh-editor.js";
import { inspectMeshForPrint } from "../web/mesh-print.js";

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

test("editor shows per-part print inspection and keeps STL disabled for invalid meshes", async () => {
  const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
  assert.match(page, /id="selected-part-print-report"[^>]*aria-live="polite"/);
  assert.match(page, /id="selected-part-print-note"/);
  assert.match(app, /import \{ inspectMeshForPrint \} from "\.\/mesh-print\.js"/);
  assert.match(app, /selectedPartPrintValid/);
  assert.match(app, /selectedPartPrintInvalid/);
  assert.match(app, /export-selected-stl"\)\.disabled = !report\.valid/);
  assert.match(app, /selectedPartPrintNote/);
});
