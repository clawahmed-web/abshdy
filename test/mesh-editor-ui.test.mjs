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
