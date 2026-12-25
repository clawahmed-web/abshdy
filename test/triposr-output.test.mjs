import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { reconstructLocalMesh } from "../lib/local-triposr.mjs";

const pythonCommand = process.platform === "win32" ? "python" : "python3";
const pythonAvailable = spawnSync(pythonCommand, ["--version"], { stdio: "ignore" }).status === 0;

test("TripoSR creates the per-image output folder before the first attempt and after each CUDA retry", {
  skip: !pythonAvailable
}, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-triposr-output-"));
  const source = path.join(root, "source");
  const model = path.join(root, "model");
  await mkdir(path.join(source, "PIL"), { recursive: true });
  await mkdir(model);
  try {
    await writeFile(path.join(model, "config.yaml"), "model: fixture\n");
    await writeFile(path.join(model, "model.ckpt"), "fixture weights\n");
    await writeFile(path.join(source, "PIL", "__init__.py"), "");
    await writeFile(path.join(source, "PIL", "Image.py"), [
      "class Fixture:",
      " size = (12, 12)",
      " def verify(self): pass",
      " def convert(self, mode): return self",
      " def resize(self, size, method): return self",
      " def alpha_composite(self, source, offset): pass",
      " def save(self, dest, format):",
      "  with __import__('builtins').open(dest, 'wb') as output: output.write(b'fixture png')",
      "class Resampling:",
      " LANCZOS = 1",
      "def open(source): return Fixture()",
      "def new(mode, size, color): return Fixture()"
    ].join("\n"));
    await writeFile(path.join(source, "torch.py"), [
      "class Device:",
      " total_memory = 4 * 1024 ** 3",
      "class Cuda:",
      " def is_available(self): return True",
      " def get_device_properties(self, index): return Device()",
      "cuda = Cuda()"
    ].join("\n"));
    await writeFile(path.join(source, "run.py"), [
      "from pathlib import Path",
      "import sys",
      "args=sys.argv[1:]",
      "assert '--no-remove-bg' in args",
      "output=Path(args[args.index('--output-dir')+1])/'0'",
      "assert output.is_dir()",
      "marker=output/'incomplete.obj'",
      "assert not marker.exists()",
      "device=args[args.index('--device')+1]",
      "if device == 'cuda:0':",
      " marker.write_text('unfinished', encoding='utf-8')",
      " sys.exit('CUDA out of memory')",
      "assert device == 'cpu'",
      "(output/'mesh.obj').write_text('# reconstructed shape\\nv 0 0 0\\nv 1 0 0\\nv 0 1 0\\nf 1 2 3\\n', encoding='utf-8')"
    ].join("\n"));
    const result = await reconstructLocalMesh(Buffer.from("fixture"), "image/png", {
      triposrDir: source, triposrModelDir: model, triposrPython: pythonCommand
    });
    assert.equal(result.compute, "cpu-fallback");
    assert.match(result.mesh.toString("utf8"), /f 1 2 3/);
    assert.ok(result.inferenceDurationMs >= 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
