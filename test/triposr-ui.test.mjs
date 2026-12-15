import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const page = await readFile(new URL("../web/index.html", import.meta.url), "utf8");
const app = await readFile(new URL("../web/app.js", import.meta.url), "utf8");
const styles = await readFile(new URL("../web/style.css", import.meta.url), "utf8");
const triposrSetup = await readFile(new URL("../scripts/setup-triposr.ps1", import.meta.url), "utf8");
const triposrSpace = await readFile(new URL("../scripts/triposr-model-space.ps1", import.meta.url), "utf8");

test("photo upload checks TripoSR and does not activate the 2.5D relief", () => {
  const start = app.indexOf('$(' + '"mesh-image").addEventListener("change", async () => {');
  const end = app.indexOf('$(' + '"generate-3d").addEventListener("click"', start);
  assert.ok(start >= 0 && end > start);
  const uploadHandler = app.slice(start, end);
  assert.match(uploadHandler, /await refreshTripoSRStatus\(\{ file, autoGenerate: true \}\)/);
  assert.doesNotMatch(uploadHandler, /setPhotoMode\(true\)|refreshPhotoRelief\(\)/);
  assert.match(app, /api\("\/api\/mesh\/status"\)/);
  assert.match(app, /autoGenerate && file && \$\("mesh-image"\)\.files\[0\] === file/);
});

test("2.5D relief is an explicit separate action and installation guidance is present", () => {
  assert.match(page, /id="build-photo-relief"[^>]*data-i18n="usePhotoRelief"[^>]*hidden/);
  assert.match(page, /id="triposr-guide"[^>]*hidden/);
  assert.match(page, /ABSHDY_TRIPOSR_MODEL_DIR/);
  assert.match(app, /\$\("build-photo-relief"\)\.addEventListener\("click"/);
});

test("3D viewport uses its actual enlarged canvas height", () => {
  assert.match(app, /targetHeight = Math\.max\(1, Math\.round\(rect\.height \* ratio\)\)/);
  assert.match(styles, /\.view\.studio-view\s*\{[^}]*1540px/s);
  assert.match(styles, /#mesh-canvas\s*\{[^}]*72vh/s);
});

test("TripoSR readiness note refreshes in the selected language", () => {
  const languageHandler = app.match(/function applyLanguage\(\) \{([\s\S]*?)\n\}/)?.[1] || "";
  assert.match(languageHandler, /renderTripoSRNote\(\)/);
  assert.match(app, /function renderTripoSRNote\(\)[\s\S]*?triposrChecking[\s\S]*?triposrUnavailable[\s\S]*?triposrReady[\s\S]*?triposrMissing/);
  assert.match(app, /triposrRuntime = status\.runtime/);
  assert.match(app, /runtime\.gpuMemoryGb < 6/);
  assert.match(app, /triposrLowVram/);
  assert.match(app, /hardware\?\.imageToMeshProfile === "below-reference"/);
  assert.match(app, /triposrHostVramLow/);
  assert.match(app, /triposrHostVramUnknown/);
  assert.match(app, /hardware\?\.imageToMeshRamConstrained/);
});

test("3D parts can be selected and dragged directly in the preview", () => {
  assert.match(page, /id="move-object-toggle"[^>]*data-i18n="moveObject"/);
  assert.match(app, /pickMeshObject, pickMeshSurface/);
  assert.match(app, /createMeshObjectDragContext[\s\S]*moveMeshObjectInView/);
  assert.match(app, /state\.mesh\.objectMoveMode[\s\S]*?pointerdown/);
  assert.match(app, /if \(!state\.mesh\.objectDragChanged\) rememberMeshEdit\(\)/);
  assert.match(app, /function finishMeshPointer[\s\S]*objectMoved[\s\S]*refreshEditorScene/);
});

test("3D parts can be split on an editable local plane and exported as separate validated STL files", () => {
  assert.match(page, /id="split-axis"[\s\S]*value="x"[\s\S]*value="y"[\s\S]*value="z"/);
  assert.match(page, /id="split-normal-x"[\s\S]*id="split-normal-y"[\s\S]*id="split-normal-z"/);
  assert.match(page, /id="split-part-count"[^>]*min="2"[^>]*max="12"/);
  assert.match(page, /id="split-mesh-object"/);
  assert.match(page, /id="export-selected-stl"/);
  assert.match(app, /splitMeshObjectIntoEqualParts\(state\.mesh\.objects, source\.id/);
  assert.match(app, /getMeshPlaneBounds\(object\.mesh, normal\)/);
  assert.match(app, /normal: selectedCutNormal\(\)/);
  assert.match(app, /const mesh = combineMeshObjects\(\[object\]\);[\s\S]*?validateClosedMesh\(mesh\)/);
  assert.match(app, /splitSuccess/);
});

test("each 3D part has an undoable color control and OBJ plus MTL export", () => {
  assert.match(page, /id="mesh-object-color"[^>]*type="color"/);
  assert.match(page, /id="mesh-object-color"[^>]*disabled/);
  assert.match(page, /objColorHint/);
  assert.match(app, /setMeshObjectColor/);
  assert.match(app, /\$\("mesh-object-color"\)\.addEventListener\("change"/);
  assert.match(app, /rememberMeshEdit\(\)[\s\S]*?setMeshObjectColor\(state\.mesh\.objects, object\.id, color\)/);
  assert.match(app, /exportObjMtlPackage\(state\.mesh\.objects\)/);
  assert.match(app, /download\(packageFiles\.materialLibraryName, packageFiles\.mtl\)[\s\S]*download\("abshdy-scene\.obj", packageFiles\.obj\)/);
  assert.match(app, /partColor:[\s\S]*colorUpdated:[\s\S]*objPackageReady/);
});

test("low-memory TripoSR retries and CPU fallback are explained in both languages", () => {
  assert.match(app, /triposrLowVram: "[^"]+"/);
  assert.equal((app.match(/triposrLowVram:/g) || []).length, 2);
  assert.match(app, /triposrCpuOnly: "[^"]+"/);
  assert.match(app, /startsWith\("cuda-low-memory-"\)/);
  assert.match(app, /gpuMemoryGb/);
  assert.match(page, /pytorchLink/);
  assert.match(page, /setup-triposr\.ps1 -PersistUserEnvironment/);
  assert.match(triposrSetup, /Read-Host 'Continue\? \[y\/N\]'/);
  assert.match(triposrSetup, /snapshot_download\(repo_id="stabilityai\/TripoSR"/);
  assert.match(triposrSetup, /SetEnvironmentVariable\('ABSHDY_TRIPOSR_DIR'.*'User'\)/);
  assert.match(triposrSetup, /requirements\.txt/);
  assert.match(triposrSetup, /CUDA Toolkit was not found[\s\S]*CPU-only extraction build/);
  assert.match(triposrSetup, /Keep downloaded source and model files outside the Abshdy repository/);
  assert.doesNotMatch(triposrSetup, /Remove-Item|\bReset-Computer\b/);
});

test("TripoSR setup uses a compatible Python and builds torchmcubes against installed PyTorch", () => {
  const launcher = triposrSetup.indexOf("@('-3.11', '-3.12', '-3.10')");
  const torchCheck = triposrSetup.indexOf("import torch; print(torch.__version__)");
  const buildTools = triposrSetup.indexOf("'scikit-build-core>=1.0'");
  const extension = triposrSetup.indexOf("pip install --no-build-isolation $torchmcubesRequirement[0]");
  assert.ok(launcher >= 0 && torchCheck > launcher && buildTools > torchCheck && extension > buildTools);
  assert.match(triposrSetup, /Visual Studio Build Tools with the C\+\+ desktop workload and Windows SDK/);
  assert.match(triposrSetup, /cmake>=3\.24,<4/);
  assert.match(triposrSetup, /requires Python 3\.10, 3\.11, or 3\.12/);
  assert.match(app, /CUDA Toolkit 12\+ is optional for GPU surface extraction/);
});

test("TripoSR setup offers an explicit local CPU-only PyTorch path", () => {
  assert.match(triposrSetup, /\[switch\]\$InstallCpuPyTorch/);
  assert.match(triposrSetup, /if \(\$InstallCpuPyTorch\)[\s\S]*pip install torch torchvision --index-url https:\/\/download\.pytorch\.org\/whl\/cpu/);
  assert.match(triposrSetup, /CPU-only PyTorch installed but failed its import check/);
  assert.match(triposrSetup, /rerun with -InstallCpuPyTorch/);
  assert.match(page, /setup-triposr\.ps1 -InstallCpuPyTorch -UsePrebuiltSurface -PersistUserEnvironment/);
  assert.match(page, /data-i18n="triposrCpuNote"/);
  assert.match(app, /triposrCpuNote: "[^\"]+"/);
  assert.equal((app.match(/triposrCpuNote:/g) || []).length, 2);
});

test("chat distinguishes Ollama states and disables sending without an installed model", () => {
  assert.match(app, /ollamaNoModels/);
  assert.match(app, /ollamaOffline/);
  assert.match(app, /ollama pull qwen2\.5:3b/);
  assert.match(app, /button\.disabled = !state\.busy && \(!state\.workspaceOnline \|\| !\$\("model"\)\.value\)/);
  assert.match(app, /if \(!state\.workspaceOnline \|\| !\$\("model"\)\.value\)[\s\S]{0,160}chatNeedsModel/);
});

test("3D UI reports only measured TripoSR inference time", () => {
  assert.match(app, /x-abshdy-3d-inference-ms/);
  assert.match(app, /triposrInferenceDuration: "[^"]+"/);
  assert.equal((app.match(/triposrInferenceDuration:/g) || []).length, 2);
  assert.match(app, /generatedInferenceDurationMs \/ 1000/);
});

test("TripoSR setup caches the DINO config and offers prebuilt CPU surface extraction", () => {
  assert.match(triposrSetup, /\[switch\]\$UsePrebuiltSurface/);
  assert.match(triposrSetup, /if \(\$UsePrebuiltSurface\)[\s\S]*scikit-image/);
  assert.match(triposrSetup, /triposr-cpu-surface\.py/);
  assert.match(triposrSetup, /hf_hub_download\(repo_id="facebook\/dino-vitb16", filename="config.json", cache_dir=sys.argv\[1\]\)/);
  assert.match(triposrSetup, /\(Test-IsWithinDirectory \$ModelRoot \$repositoryRoot\)/);
});

test("TripoSR setup skips the unused Numba warmup only for the local CLI check", () => {
  assert.match(triposrSetup, /GetEnvironmentVariable\('NUMBA_DISABLE_JIT', 'Process'\)/);
  assert.match(triposrSetup, /SetEnvironmentVariable\('NUMBA_DISABLE_JIT', '1', 'Process'\)[\s\S]*\$sourceScript --help[\s\S]*finally[\s\S]*SetEnvironmentVariable\('NUMBA_DISABLE_JIT', \$previousNumbaSetting, 'Process'\)/);
  assert.match(triposrSetup, /rembg\[cpu\]==2\.0\.69/);
});

test("TripoSR checks the model drive and downloads only missing assets from the pinned revision", () => {
  assert.match(triposrSetup, /1\.68 GB/);
  const check = triposrSetup.indexOf("Assert-TripoSRModelSpace -ModelRoot");
  const source = triposrSetup.indexOf("& $git.Source clone");
  const download = triposrSetup.indexOf("snapshot_download(repo_id=");
  assert.ok(check >= 0 && check < source && source < download);
  assert.match(triposrSetup, /revision=sys\.argv\[2\], allow_patterns=sys\.argv\[3:\]/);
  assert.match(triposrSetup, /\$verified = Get-TripoSRDownloadPlan -ModelRoot \$ModelRoot/);
  assert.match(triposrSpace, /1677246742/);
  assert.match(triposrSpace, /AvailableFreeSpace/);
  assert.match(triposrSpace, /Get-FileHash -LiteralPath \$target -Algorithm SHA256/);
});
