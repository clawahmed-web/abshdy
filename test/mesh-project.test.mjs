import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createMeshObject, createPrimitiveMesh, setMeshFaceColors } from "../web/mesh-editor.js";
import { deserializeMeshProject, serializeMeshProject } from "../web/mesh-project.js";

function makeObject(id, color = [0.2, 0.6, 0.9, 0.75]) {
  return createMeshObject(createPrimitiveMesh("Box"), {
    id,
    name: "Editable shell",
    kind: "imported",
    material: {
      name: "Paint",
      baseColorFactor: color,
      metallicFactor: 0.35,
      roughnessFactor: 0.65,
      alphaMode: "BLEND",
      baseColorTexture: { mimeType: "image/png", bytes: new Uint8Array([0, 1, 127, 255]), texCoord: 0 }
    }
  });
}

function snapshot(objects, selectedObjectId) {
  return { objects, selectedObjectId };
}

test("3D project round-trip keeps editable geometry, transforms, PBR material, and texture bytes", () => {
  const object = makeObject("part-a");
  object.transform = { position: [12, -4, 7], rotation: [5, 90, -12], scale: [1.2, 0.8, 2] };
  const encoded = serializeMeshProject({ objects: [object], selectedObjectId: object.id });
  const restored = deserializeMeshProject(encoded.content);

  assert.equal(restored.objects.length, 1);
  assert.equal(restored.selectedObjectId, "part-a");
  assert.deepEqual(restored.objects[0].mesh, object.mesh);
  assert.deepEqual(restored.objects[0].transform, object.transform);
  assert.deepEqual(restored.objects[0].material, object.material);
  assert.equal(restored.historyTruncated, false);
});

test("3D project round-trip keeps painted colors for individual surface faces", () => {
  const source = makeObject("painted-part");
  const object = setMeshFaceColors([source], source.id, [0, 2], "#ff8040")[0];
  const encoded = serializeMeshProject({ objects: [object], selectedObjectId: object.id });
  const restored = deserializeMeshProject(encoded.content);
  assert.deepEqual(restored.objects[0].material.faceColors, object.material.faceColors);
});

test("3D project round-trip keeps selected part and undo/redo scenes", () => {
  const current = makeObject("current");
  const previous = makeObject("previous", [0.8, 0.1, 0.2, 1]);
  const redo = makeObject("redo", [0.1, 0.8, 0.2, 1]);
  const encoded = serializeMeshProject({
    objects: [current], selectedObjectId: "current",
    undoStack: [snapshot([previous], "previous")],
    redoStack: [snapshot([redo], "redo")]
  });
  const restored = deserializeMeshProject(encoded.content);

  assert.equal(restored.undoStack.length, 1);
  assert.equal(restored.redoStack.length, 1);
  assert.equal(restored.undoStack[0].selectedObjectId, "previous");
  assert.equal(restored.redoStack[0].objects[0].material.baseColorFactor[1], 0.8);
  assert.deepEqual([...restored.undoStack[0].objects[0].material.baseColorTexture.bytes], [0, 1, 127, 255]);
});

test("project save bounds historical snapshots and reports when history was shortened", () => {
  const current = makeObject("current");
  const undoStack = Array.from({ length: 10 }, (_, index) => snapshot([makeObject("undo-" + index)], "undo-" + index));
  const encoded = serializeMeshProject({ objects: [current], selectedObjectId: "current", undoStack });
  const restored = deserializeMeshProject(encoded.content);

  assert.equal(encoded.historyTruncated, true);
  assert.equal(restored.historyTruncated, true);
  assert.equal(restored.undoStack.length, 8);
  assert.equal(restored.undoStack[0].objects[0].id, "undo-2");
});

test("project loader rejects unsupported versions, invalid transforms, and malformed embedded bytes", () => {
  const encoded = serializeMeshProject({ objects: [makeObject("part")], selectedObjectId: "part" });
  const unsupported = JSON.parse(encoded.content);
  unsupported.version += 1;
  assert.throws(() => deserializeMeshProject(JSON.stringify(unsupported)), /supported/i);

  const invalidTransform = JSON.parse(encoded.content);
  invalidTransform.scene.objects[0].transform.scale[0] = 0;
  assert.throws(() => deserializeMeshProject(JSON.stringify(invalidTransform)), /scale/i);

  const invalidTexture = JSON.parse(encoded.content);
  invalidTexture.scene.objects[0].material.baseColorTexture.bytes.__abshdy3dBytes = "%%%";
  assert.throws(() => deserializeMeshProject(JSON.stringify(invalidTexture)), /texture data/i);
});

test("project loader rejects a selected object id that does not exist", () => {
  const encoded = serializeMeshProject({ objects: [makeObject("part")], selectedObjectId: "part" });
  const project = JSON.parse(encoded.content);
  project.scene.selectedObjectId = "missing";
  assert.throws(() => deserializeMeshProject(JSON.stringify(project)), /selection/i);
});

test("3D project save and load controls use a local JSON file and restore history after confirmation", async () => {
  const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
  const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
  assert.match(page, /id="save-mesh-project"/);
  assert.match(page, /id="load-mesh-project"/);
  assert.match(page, /id="mesh-project-file"[^>]*accept="\.json,application\/json"[^>]*hidden/);
  assert.match(app, /serializeMeshProject\(\{/);
  assert.match(app, /deserializeMeshProject\(await file\.text\(\)\)/);
  assert.match(app, /if \(!window\.confirm\(t\("projectLoadConfirm"\)\)\) return/);
  assert.match(app, /state\.mesh\.undoStack = project\.undoStack/);
  assert.match(app, /projectSavedHistoryTrimmed/);
});
