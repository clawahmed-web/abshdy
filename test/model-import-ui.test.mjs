import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");

test("3D editor exposes OBJ, MTL, and GLB local import with texture-preview limits stated", () => {
  assert.match(page, /id="mesh-import-files"[^>]*accept="[^"]*\.obj[^"]*\.mtl[^"]*\.glb[^"]*"[^>]*multiple/);
  assert.match(page, /data-i18n="modelImportHint"/);
  assert.match(app, /parseGlbScene\(await file\.arrayBuffer\(\)\)/);
  assert.match(app, /parseObjScene\(await objFile\.text\(\), mtlText\)/);
  assert.match(app, /The selected model files must total 24 MiB or less/);
  assert.match(app, /material: part\.material \|\| null/);
});
