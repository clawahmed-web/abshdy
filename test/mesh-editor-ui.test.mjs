import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");

test("3D editor can color a selected surface region and export its face materials", () => {
  assert.match(page, /id="mesh-surface-color"[^>]*type="color"/);
  assert.match(page, /id="paint-surface-selection"[^>]*data-i18n="paintSurfaceSelection"[^>]*disabled/);
  assert.match(app, /setMeshFaceColors\(state\.mesh\.objects, object\.id, faceIndexes/);
  assert.match(app, /paint-surface-selection"\)\.addEventListener\("click"/);
  assert.match(app, /exportObjMtlPackage\(state\.mesh\.objects\)/);
  assert.match(app, /surfacePaintColor:[\s\S]*paintSurfaceSelection:[\s\S]*surfacePainted:/);
});

test("3D editor offers a localized multi-part 3MF export with slicer color limits", () => {
  assert.match(page, /id="export-3mf"[^>]*data-i18n="exportThreeMf"/);
  assert.match(page, /data-i18n="threeMfHint"/);
  assert.match(app, /exportThreeMfPackage\(state\.mesh\.objects\)/);
  assert.match(app, /threeMfReady:[\s\S]*threeMfError:[\s\S]*threeMfNeedsRepair:/);
  assert.match(app, /export-3mf"\)\.addEventListener\("click"/);
  assert.match(app, /model\/3mf/);
});

test("3D editor can download all printable scene parts as separate STL files in one ZIP", () => {
  assert.match(page, /id="export-stl-zip"[^>]*data-i18n="exportStlBundle"/);
  assert.match(page, /data-i18n="stlBundleHint"/);
  assert.match(app, /exportStlBundle\(state\.mesh\.objects\)/);
  assert.match(app, /export-stl-zip"\)\.addEventListener\("click"/);
  assert.match(app, /application\/zip/);
  assert.match(app, /stlBundleReady:[\s\S]*stlBundleError:[\s\S]*stlBundleNeedsRepair:/);
});

test("3D print splitter exposes a custom local plane normal", () => {
  for (const axis of ["x", "y", "z"]) assert.match(page, new RegExp(`id="split-normal-${axis}"`));
  assert.match(page, /option value="custom" data-i18n="customDirection"/);
  assert.match(app, /getMeshPlaneBounds\(object\.mesh, normal\)/);
  assert.match(app, /normal: selectedCutNormal\(\)/);
  assert.match(app, /split-normal-x[\s\S]*split-normal-y[\s\S]*split-normal-z/);
  assert.match(page, /id="split-part-count"[^>]*min="2"[^>]*max="12"/);
  assert.match(app, /splitMeshObjectIntoEqualParts[\s\S]*parts: \$\("split-part-count"\)\.valueAsNumber/);
});

test("3D editor exposes local union, subtraction, and intersection controls", () => {
  assert.match(page, /id="mesh-boolean-controls"[^>]*hidden/);
  assert.match(page, /id="mesh-boolean-target"/);
  assert.match(page, /id="mesh-boolean-tool"/);
  assert.match(page, /id="mesh-boolean-operation"[\s\S]*value="union"[\s\S]*value="subtract"[\s\S]*value="intersect"/);
  assert.match(page, /id="mesh-boolean-apply"/);
  assert.match(app, /appendMeshObject, applyMeshBoolean, combineMeshObjects/);
  assert.match(app, /function syncMeshBooleanControls\(\)/);
  assert.match(app, /mesh-boolean-apply"\)\.addEventListener\("click"[\s\S]*applyMeshBoolean\(/);
  assert.match(app, /booleanTitle:[\s\S]*booleanHint:[\s\S]*booleanSuccess:[\s\S]*booleanError:/);
});

test("3D editor exposes a localized, limited planar hole-repair action", () => {
  assert.match(page, /id="repair-mesh-holes"[^>]*data-i18n="repairMeshHoles"[^>]*disabled/);
  assert.match(page, /data-i18n="repairHolesHint"/);
  assert.match(app, /repairMeshHoles\(state\.mesh\.objects, object\.id\)/);
  assert.match(app, /repair-mesh-holes"\)\.addEventListener\("click"/);
  assert.match(app, /repairHolesNonPlanar:[\s\S]*repairHolesUnsafe:/);
  assert.match(app, /repairHolesError:\s*"Could not cap the openings:/);
});

test("printer fit suggestions can be applied to the selected part as an undoable edit", () => {
  assert.match(page, /id="printer-fit-orientation-controls" hidden/);
  assert.match(page, /id="printer-fit-orientation"/);
  assert.match(page, /id="apply-printer-fit-orientation"[^>]*disabled/);
  assert.match(app, /applyMeshObjectAxisPermutation\(state\.mesh\.objects, object\.id, sourceAxes\)/);
  assert.match(app, /const objects = applyMeshObjectAxisPermutation[\s\S]*rememberMeshEdit\(\)[\s\S]*state\.mesh\.objects = objects/);
  assert.match(app, /printerFitApplied:[\s\S]*printerFitApplyError:/);
});


test("print split controls stage piece dimensions before making one undoable edit", () => {
  assert.match(page, /id="printer-split-controls" hidden/);
  assert.match(page, /id="preview-printer-split"[^>]*type="button"/);
  assert.match(page, /<ol id="printer-split-parts"/);
  assert.match(page, /id="apply-printer-split"[^>]*hidden/);
  assert.match(app, /planBuildVolumeSplit\(scene, object\.id, bed, newMeshObjectId\)/);
  assert.match(app, /preview\.scene !== state\.mesh\.objects/);
  assert.match(app, /applyEditableMeshSplit\(preview\.objectId, preview\.plan\)/);
  assert.match(app, /function applyEditableMeshSplit\(sourceId, split\) \{\s*rememberMeshEdit\(\);\s*state\.mesh\.objects = split\.objects/);
});

test("the 3D editor uses generated face colors and lets the user apply a uniform color", () => {
  assert.match(app, /material: mesh\.faceColors \? \{ faceColors: mesh\.faceColors \} : null/);
  assert.match(page, /id="mesh-uniform-color"[^>]*data-i18n="useUniformPartColor"[^>]*hidden/);
  assert.match(app, /\$\("mesh-uniform-color"\)\.hidden = !object\?\.material\?\.faceColors\?\.length/);
  assert.match(app, /\$\("mesh-uniform-color"\)\.addEventListener\("click"[\s\S]*setMeshObjectColor\(state\.mesh\.objects, object\.id, color, \{ uniform: true \}\)[\s\S]*rememberMeshEdit\(\)/);
});
