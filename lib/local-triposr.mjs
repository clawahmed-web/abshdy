import { spawn } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

const MAX_IMAGE_PIXELS = 12_000_000;
const MAX_OBJ_BYTES = 24 * 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};
const OFFLINE_ENV = {
  HF_HUB_OFFLINE: "1",
  TRANSFORMERS_OFFLINE: "1",
  HF_DATASETS_OFFLINE: "1",
  HUGGINGFACE_HUB_DISABLE_TELEMETRY: "1",
  // TripoSR imports rembg even with --no-remove-bg. Skip the unused pymatting JIT compilation.
  NUMBA_DISABLE_JIT: "1"
};

function failure(message, status, details = {}) {
  return Object.assign(new Error(message), { status, ...details });
}

function runProcess(command, args, { cwd, timeoutMs, env, label }) {
  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let outputLimit = false;
    let settled = false;
    const child = spawn(command, args, {
      cwd,
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    const append = (current, chunk) => {
      const next = current + chunk.toString("utf8");
      if (next.length > 32768) {
        outputLimit = true;
        child.kill();
        return current;
      }
      return next;
    };
    child.stdout.on("data", chunk => { stdout = append(stdout, chunk); });
    child.stderr.on("data", chunk => { stderr = append(stderr, chunk); });
    child.once("error", error => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(failure(error.code === "ENOENT" ?
        "Local TripoSR needs Python configured with ABSHDY_PYTHON." :
        "Could not start the local TripoSR process.", 503));
    });
    child.once("close", code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (timedOut) return reject(failure(label + " exceeded its time limit.", 504));
      if (outputLimit) return reject(failure(label + " produced too much diagnostic output.", 413));
      if (code !== 0) {
        return reject(failure(label + " failed.", 422, { stderr, exitCode: code }));
      }
      resolve({ stdout, stderr });
    });
  });
}

async function requireFile(filePath, label) {
  try {
    const info = await fs.stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
  } catch {
    throw failure("Local TripoSR setup is incomplete: " + label + " is missing.", 503);
  }
}

function getConfiguration(options) {
  const rootValue = options.triposrDir ?? process.env.ABSHDY_TRIPOSR_DIR ?? "";
  const modelValue = options.triposrModelDir ?? process.env.ABSHDY_TRIPOSR_MODEL_DIR ?? "";
  const python = options.triposrPython ?? process.env.ABSHDY_PYTHON ?? "python";
  if (typeof rootValue !== "string" || !rootValue.trim() ||
      typeof modelValue !== "string" || !modelValue.trim() ||
      typeof python !== "string" || !python.trim()) {
    throw failure("Install TripoSR and its model files locally, then set ABSHDY_TRIPOSR_DIR and ABSHDY_TRIPOSR_MODEL_DIR.", 503);
  }
  return {
    root: path.resolve(rootValue),
    model: path.resolve(modelValue),
    python: python.trim()
  };
}

async function isRegularFile(filePath) {
  try {
    return (await fs.stat(filePath)).isFile();
  } catch {
    return false;
  }
}

async function offlineTripoSREnvironment(config) {
  const env = { ...process.env, ...OFFLINE_ENV };
  const managedCache = path.join(config.model, "hub-cache");
  const cacheInfo = await fs.stat(managedCache).catch(() => null);
  if (cacheInfo?.isDirectory()) env.HF_HUB_CACHE = managedCache;
  return env;
}

function missingPythonDependency(stderr) {
  const match = String(stderr || "").match(/No module named [\"']([^\"']+)[\"']/i);
  if (!match) return "";
  const name = match[1].split(".")[0];
  if (!/^[A-Za-z0-9_-]{1,48}$/.test(name)) return "TripoSR Python dependencies";
  const common = { PIL: "Pillow", torch: "PyTorch", numpy: "NumPy" };
  return common[name] || "Python package: " + name;
}

async function checkTripoSRRuntime(config, options) {
  if (typeof options.triposrRuntimeProbe === "function") {
    return options.triposrRuntimeProbe({ root: config.root, python: config.python });
  }

  const env = await offlineTripoSREnvironment(config);
  const runtimeScript = [
    "import contextlib,io,json,runpy,sys,torch",
    "from PIL import Image",
    "from omegaconf import OmegaConf",
    "model_config=OmegaConf.load(sys.argv[2])",
    "if model_config.get('image_tokenizer_cls') == 'tsr.models.tokenizers.image.DINOSingleImageTokenizer':",
    " from huggingface_hub import hf_hub_download",
    " from huggingface_hub.utils import LocalEntryNotFoundError",
    " repo=(model_config.get('image_tokenizer') or {}).get('pretrained_model_name_or_path','facebook/dino-vitb16')",
    " try: hf_hub_download(repo_id=repo,filename='config.json',local_files_only=True)",
    " except LocalEntryNotFoundError: raise RuntimeError('ABSHDY_TRIPOSR_DINO_CONFIG_MISSING') from None",
    "cuda=bool(torch.cuda.is_available())",
    "memory=round(torch.cuda.get_device_properties(0).total_memory/1024**3,1) if cuda else None",
    "help_output=io.StringIO()",
    "sys.argv=[sys.argv[1],'--help']",
    "try:",
    " with contextlib.redirect_stdout(help_output): runpy.run_path(sys.argv[0],run_name='__main__')",
    "except SystemExit as error:",
    " if error.code not in (0,None): raise",
    "if 'usage:' not in help_output.getvalue().lower(): raise RuntimeError('TripoSR CLI help was not produced')",
    "print(json.dumps({'python':sys.version.split()[0],'torch':torch.__version__,'cuda':cuda,'gpuMemoryGb':memory}))"
  ].join("\n");

  let runtimeResult;
  try {
    runtimeResult = await runProcess(config.python, ["-c", runtimeScript, path.join(config.root, "run.py"), path.join(config.model, "config.yaml")], {
      cwd: config.root, env, timeoutMs: options.triposrCheckTimeoutMs || 45000,
      label: "Local TripoSR Python check"
    });
  } catch (error) {
    if (/ABSHDY_TRIPOSR_DINO_CONFIG_MISSING/.test(error.stderr || "")) {
      return { ready: false, missing: ["DINO config.json"], runtime: null };
    }
    const dependency = missingPythonDependency(error.stderr);
    const label = dependency ||
      (error.message.includes("needs Python configured") ? "Python interpreter" :
        error.status === 504 ? "Python runtime check timed out" : "Python with Pillow and PyTorch");
    return { ready: false, missing: [label], runtime: null };
  }

  let runtime;
  try {
    runtime = JSON.parse(runtimeResult.stdout.trim().split(/\r?\n/).at(-1));
  } catch {
    return { ready: false, missing: ["Python runtime check"], runtime: null };
  }
  if (typeof runtime.python !== "string" || typeof runtime.torch !== "string" ||
      typeof runtime.cuda !== "boolean" ||
      (runtime.gpuMemoryGb !== null && !Number.isFinite(runtime.gpuMemoryGb))) {
    return { ready: false, missing: ["Python runtime check"], runtime: null };
  }

  return {
    ready: true,
    missing: [],
    runtime: {
      pythonVersion: runtime.python,
      torchVersion: runtime.torch,
      cudaAvailable: runtime.cuda,
      gpuMemoryGb: runtime.gpuMemoryGb
    }
  };
}

// Return only the names of missing requirements. Never include configured paths in
// readiness results because this endpoint is also used by the browser UI.
export async function inspectLocalTripoSR(options = {}) {
  const rootValue = options.triposrDir ?? process.env.ABSHDY_TRIPOSR_DIR ?? "";
  const modelValue = options.triposrModelDir ?? process.env.ABSHDY_TRIPOSR_MODEL_DIR ?? "";
  const root = typeof rootValue === "string" ? rootValue.trim() : "";
  const model = typeof modelValue === "string" ? modelValue.trim() : "";
  const missing = [];

  if (!root) missing.push("ABSHDY_TRIPOSR_DIR");
  else if (!(await isRegularFile(path.join(path.resolve(root), "run.py")))) missing.push("run.py");

  if (!model) missing.push("ABSHDY_TRIPOSR_MODEL_DIR");
  else {
    const modelDirectory = path.resolve(model);
    if (!(await isRegularFile(path.join(modelDirectory, "config.yaml")))) missing.push("config.yaml");
    if (!(await isRegularFile(path.join(modelDirectory, "model.ckpt")))) missing.push("model.ckpt");
  }

  let runtime = null;
  if (missing.length === 0) {
    let config;
    try {
      config = getConfiguration(options);
      const checked = await checkTripoSRRuntime(config, options);
      runtime = checked.runtime;
      missing.push(...checked.missing);
    } catch {
      missing.push("Python runtime configuration");
    }
  }

  return { ready: missing.length === 0, missing, runtime };
}

function isCudaOutOfMemory(error) {
  return /cuda[^\n]*out of memory|out of memory[^\n]*cuda|cublas_status_alloc_failed/i.test(error.stderr || "");
}

export function getTripoSRChunkSchedule(gpuMemoryGb) {
  if (Number.isFinite(gpuMemoryGb) && gpuMemoryGb > 0 && gpuMemoryGb < 4) return [32];
  if (Number.isFinite(gpuMemoryGb) && gpuMemoryGb >= 4 && gpuMemoryGb < 6) return [64, 32];
  return [256, 128, 64, 32];
}

export async function runTripoSRWithMemoryFallback(run, resetOutput, cudaAvailable, gpuMemoryGb = null) {
  if (typeof run !== "function" || typeof resetOutput !== "function") {
    throw new TypeError("TripoSR memory fallback requires runner and output reset functions.");
  }
  if (!cudaAvailable) {
    await run("cpu", 256);
    return "cpu";
  }
  for (const chunkSize of getTripoSRChunkSchedule(gpuMemoryGb)) {
    try {
      await run("cuda:0", chunkSize);
      return "cuda-low-memory-" + chunkSize;
    } catch (error) {
      if (!isCudaOutOfMemory(error)) throw error;
      await resetOutput();
    }
  }
  await run("cpu", 256);
  return "cpu-fallback";
}

export async function reconstructLocalMesh(bytes, mimeType, options = {}) {
  const extension = IMAGE_EXTENSIONS[mimeType];
  if (!extension) throw failure("Use a JPEG, PNG, or WebP image.", 415);
  const config = getConfiguration(options);
  const scriptPath = path.join(config.root, "run.py");
  await requireFile(scriptPath, "run.py");
  await requireFile(path.join(config.model, "config.yaml"), "model config.yaml");
  await requireFile(path.join(config.model, "model.ckpt"), "model.ckpt");

  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "abshdy-triposr-"));
  const inputPath = path.join(directory, "input" + extension);
  const preparedPath = path.join(directory, "prepared.png");
  const outputPath = path.join(directory, "output");
  const meshPath = path.join(outputPath, "0", "mesh.obj");
  // Upstream expects the per-image directory to exist when --no-remove-bg is used.
  const prepareOutput = () => fs.mkdir(path.dirname(meshPath), { recursive: true });
  try {
    await prepareOutput();
    await fs.writeFile(inputPath, bytes, { flag: "wx", mode: 0o600 });
    const env = await offlineTripoSREnvironment(config);
    const preflight = [
      "import json,sys",
      "from PIL import Image",
      "import torch",
      "image=Image.open(sys.argv[1])",
      "width,height=image.size",
      "image.verify()",
      "cuda=bool(torch.cuda.is_available())",
      "gpu_memory_gb=round(torch.cuda.get_device_properties(0).total_memory/(1024**3),2) if cuda else None",
      "print(json.dumps({'width':width,'height':height,'cuda':cuda,'gpuMemoryGb':gpu_memory_gb}))"
    ].join(";");
    let check;
    try {
      check = await runProcess(config.python, ["-c", preflight, inputPath], {
        cwd: config.root, env, timeoutMs: 30000, label: "Local image and model preflight"
      });
    } catch (error) {
      if (error.status === 422) {
        if (/ModuleNotFoundError|ImportError|No module named/i.test(error.stderr || "")) {
          throw failure("The local TripoSR Python environment is missing Pillow or PyTorch.", 503);
        }
        throw failure("The image could not be decoded by the local Python environment.", 400);
      }
      throw error;
    }
    let capabilities;
    try {
      capabilities = JSON.parse(check.stdout.trim().split(/\r?\n/).at(-1));
    } catch {
      throw failure("The local TripoSR environment returned an invalid preflight result.", 503);
    }
    if (!Number.isSafeInteger(capabilities.width) || !Number.isSafeInteger(capabilities.height) ||
        capabilities.width < 1 || capabilities.height < 1) {
      throw failure("The image dimensions are invalid.", 400);
    }
    if (capabilities.width * capabilities.height > MAX_IMAGE_PIXELS) {
      throw failure("Image resolution exceeds the safe limit (12 megapixels).", 413);
    }

    const prepare = [
      "import sys",
      "from PIL import Image",
      "source=Image.open(sys.argv[1]).convert('RGBA')",
      "width,height=source.size",
      "side=max(width,height)",
      "scale=min(side*0.85/width,side*0.85/height)",
      "size=(max(1,round(width*scale)),max(1,round(height*scale)))",
      "source=source.resize(size,Image.Resampling.LANCZOS)",
      "canvas=Image.new('RGBA',(side,side),(128,128,128,255))",
      "canvas.alpha_composite(source,((side-size[0])//2,(side-size[1])//2))",
      "canvas.convert('RGB').save(sys.argv[2],format='PNG')"
    ].join(";");
    try {
      await runProcess(config.python, ["-c", prepare, inputPath, preparedPath], {
        cwd: config.root, env, timeoutMs: 30000, label: "Local image preparation"
      });
    } catch (error) {
      if (error.status === 422) {
        if (/ModuleNotFoundError|ImportError|No module named/i.test(error.stderr || "")) {
          throw failure("The local TripoSR Python environment is missing Pillow.", 503);
        }
        throw failure("The image could not be prepared by the local Python environment.", 400);
      }
      throw error;
    }

    const run = async (device, chunkSize) => {
      const args = [
        scriptPath, preparedPath,
        "--output-dir", outputPath,
        "--pretrained-model-name-or-path", config.model,
        "--device", device,
        "--chunk-size", String(chunkSize),
        "--mc-resolution", "128",
        "--model-save-format", "obj",
        "--no-remove-bg"
      ];
      return runProcess(config.python, args, {
        cwd: config.root, env, timeoutMs: options.triposrTimeoutMs || 20 * 60 * 1000,
        label: "Local 3D reconstruction"
      });
    };

    const resetOutput = async () => {
      await fs.rm(outputPath, { recursive: true, force: true });
      await prepareOutput();
    };
    const inferenceStartedAt = process.hrtime.bigint();
    const compute = await runTripoSRWithMemoryFallback(run, resetOutput, capabilities.cuda, capabilities.gpuMemoryGb);
    const inferenceDurationMs = Number((process.hrtime.bigint() - inferenceStartedAt) / 1000000n);

    let mesh;
    try {
      const info = await fs.stat(meshPath);
      if (!info.isFile() || info.size < 32 || info.size > MAX_OBJ_BYTES) {
        throw failure("The generated OBJ is outside the allowed size range.", 413);
      }
      mesh = await fs.readFile(meshPath);
    } catch (error) {
      if (error.status) throw error;
      throw failure("TripoSR did not produce a mesh file.", 502);
    }
    const source = mesh.toString("utf8");
    if (!/^\s*v\s/m.test(source) || !/^\s*f\s/m.test(source)) {
      throw failure("TripoSR produced an invalid OBJ mesh.", 502);
    }
    return { mesh, compute, inferenceDurationMs };
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}
