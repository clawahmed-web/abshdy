import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { inspectLocalTripoSR, reconstructLocalMesh } from "../lib/local-triposr.mjs";
import { combineMeshObjects, createMeshObject, setMeshObjectColor, setMeshVertex } from "../web/mesh-editor.js";
import { inspectMeshForPrint, planBuildVolumeSplit } from "../web/mesh-print.js";
import { parseObjMesh } from "../web/obj-mesh.js";
import { exportBinaryStl } from "../web/photo-relief.js";

const [imageFile, outputObj] = process.argv.slice(2);
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" }[extname(imageFile ?? "").toLowerCase()];
if (!mime) {
  console.error("Usage: node scripts/verify-local-triposr.mjs IMAGE.png [OUTPUT.obj]");
  process.exit(2);
}

try {
  const status = await inspectLocalTripoSR();
  console.log(JSON.stringify({ readiness: status }));
  assert.ok(status.ready, "Configure the local TripoSR source, model files, and Python before running this check.");

  const result = await reconstructLocalMesh(await readFile(imageFile), mime);
  assert.ok(result.inferenceDurationMs > 0, "Expected a measured model run time.");
  const mesh = parseObjMesh(result.mesh.toString("utf8"));
  const object = createMeshObject(mesh, {
    id: "reconstruction", name: "Reconstruction", kind: "ai",
    material: mesh.faceColors ? { faceColors: mesh.faceColors } : null
  });
  const print = inspectMeshForPrint([object], object.id);
  assert.ok(print.dimensionsMm.every(size => Number.isFinite(size) && size > 0));
  if (outputObj) await writeFile(outputObj, result.mesh, { flag: "wx" });

  const originalVertex = [...object.mesh.vertices[0]];
  const changedVertex = [originalVertex[0] + 0.01, originalVertex[1], originalVertex[2]];
  const edited = setMeshVertex([object], object.id, 0, changedVertex);
  const recolored = setMeshObjectColor(edited, object.id, "#1670ad", { uniform: true });
  assert.deepEqual(recolored[0].mesh.vertices[0], changedVertex);
  assert.equal(recolored[0].material.baseColorFactor[0], 0x16 / 255);
  assert.deepEqual(object.mesh.vertices[0], originalVertex);

  const resultSummary = {
    compute: result.compute,
    inferenceDurationMs: result.inferenceDurationMs,
    vertices: mesh.vertices.length,
    triangles: print.triangles,
    dimensionsMm: print.dimensionsMm,
    volumeMm3: print.volumeMm3,
    geometryEditVerified: true,
    colorEditVerified: true,
    generatedColoredFaces: object.material?.faceColors?.length ?? 0,
    printClosed: print.valid,
    firstPrintError: print.errors[0] ?? null,
    stlBytes: null,
    splitStatus: null
  };
  if (print.valid) {
    resultSummary.stlBytes = exportBinaryStl(combineMeshObjects([object])).byteLength;
    const axis = print.dimensionsMm.indexOf(Math.max(...print.dimensionsMm));
    const bed = print.dimensionsMm.map((size, index) => index === axis ? size * 0.6 : size + 1);
    let id = 0;
    const plan = planBuildVolumeSplit([object], object.id, bed, () => "smoke-" + (++id));
    resultSummary.splitStatus = plan.status;
    if (plan.status === "ready") {
      resultSummary.splitPieces = plan.reports.map(report => ({
        closed: report.valid,
        dimensionsMm: report.dimensionsMm
      }));
    }
  }
  console.log(JSON.stringify(resultSummary, null, 2));
} catch (error) {
  console.error(error.message);
  if (error.stderr) console.error(error.stderr.slice(-5000));
  process.exitCode = 1;
}
