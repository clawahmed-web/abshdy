import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { promisify } from "node:util";

const readSystemText = path => readFile(path, "utf8");

export function parseCgroupMemoryLimit(value, hostMemoryBytes) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  const bytes = Number(text);
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || !Number.isSafeInteger(hostMemoryBytes) ||
      hostMemoryBytes <= 0 || bytes >= hostMemoryBytes) return null;
  return bytes;
}

export function parseCgroupCpuQuota(value) {
  const [quotaText, periodText] = String(value ?? "").trim().split(/\s+/);
  const quota = Number(quotaText);
  const period = Number(periodText);
  if (!quotaText || !periodText || quotaText === "max" || !Number.isFinite(quota) ||
      !Number.isFinite(period) || quota <= 0 || period <= 0) return null;
  return Math.round((quota / period) * 100) / 100;
}

export function parseNvidiaSmiMemoryGb(output) {
  const values = String(output ?? "").split(/\r?\n/).map(line => Number(line.trim()))
    .filter(value => Number.isFinite(value) && value > 0 && value <= 1_000_000);
  return values.length ? Math.round(Math.max(...values) / 1024 * 10) / 10 : null;
}

export function getNvidiaVramGb(result) {
  if (result?.status !== 0 || typeof result.stdout !== "string") return null;
  return parseNvidiaSmiMemoryGb(result.stdout);
}

export function classifyHardwareResources(totalRamGb, vramGb) {
  const ram = Number.isFinite(totalRamGb) && totalRamGb > 0 ? totalRamGb : null;
  const vram = Number.isFinite(vramGb) && vramGb > 0 ? vramGb : null;
  const profile = ram === null || ram < 8 ? "low-end" : ram < 16 ? "balanced" :
    (vram !== null && vram >= 8 ? "high-vram" : "high-memory");
  const imageToMeshProfile = vram === null ? "unknown" :
    vram < 6 ? "below-reference" : "reference-or-higher";
  return {
    profile,
    guidance: profile === "low-end" ? "Prefer small quantized local models and short context." :
      profile === "balanced" ? "Use compact models; measure latency before increasing context." :
      profile === "high-vram" ? "A larger local model may fit; verify its actual VRAM use." :
      "System memory is ample; GPU inference still depends on detected VRAM.",
    imageToMeshProfile,
    imageToMeshRamConstrained: ram !== null && ram < 8
  };
}

export function estimateLocalModelMemoryBudget({ vramGb, totalRamGb } = {}) {
  const gpuMemoryGb = Number.isFinite(vramGb) && vramGb > 0 ? vramGb : null;
  const systemMemoryGb = Number.isFinite(totalRamGb) && totalRamGb > 0 ? totalRamGb : null;
  const basis = gpuMemoryGb !== null ? "gpu-vram" : systemMemoryGb !== null ? "system-ram" : "unknown";
  const availableGb = gpuMemoryGb ?? systemMemoryGb;
  const fraction = gpuMemoryGb !== null ? 0.8 : systemMemoryGb !== null ? 0.35 : 0;
  return {
    basis,
    budgetBytes: availableGb === null ? 0 : Math.floor(availableGb * fraction * 1024 ** 3),
    headroomPercent: availableGb === null ? 0 : Math.round((1 - fraction) * 100),
    advisory: true
  };
}

export function chooseLocalModelRecommendation(models, budgetBytes) {
  if (!Array.isArray(models) || !Number.isFinite(budgetBytes) || budgetBytes <= 0) return null;
  return models.filter(model => Number.isFinite(model?.sizeBytes) &&
      model.sizeBytes > 0 && model.sizeBytes <= budgetBytes)
    .sort((a, b) => b.sizeBytes - a.sizeBytes)[0] || null;
}

async function readOptional(readText, path) {
  try {
    const value = await readText(path);
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function findCgroupPath(contents, controller) {
  for (const line of String(contents ?? "").split(/\r?\n/)) {
    const firstColon = line.indexOf(":");
    const secondColon = line.indexOf(":", firstColon + 1);
    if (firstColon < 0 || secondColon < 0) continue;
    const hierarchy = line.slice(0, firstColon);
    const controllers = line.slice(firstColon + 1, secondColon).split(",").filter(Boolean);
    const path = line.slice(secondColon + 1).trim();
    if ((hierarchy === "0" && !controllers.length) || controllers.includes(controller)) {
      const segments = path.split("/").filter(Boolean);
      if (segments.some(segment => segment === "." || segment === "..")) return null;
      return segments;
    }
  }
  return null;
}

function cgroupFilePaths(root, relativeSegments, filename) {
  const nested = [root, ...(relativeSegments || []), filename].join("/").replace(/\/{2,}/g, "/");
  const direct = [root, filename].join("/").replace(/\/{2,}/g, "/");
  return [...new Set([nested, direct])];
}

async function readFirst(readText, paths) {
  for (const path of paths) {
    const value = await readOptional(readText, path);
    if (value !== null) return value;
  }
  return null;
}

export async function getHardwareResources({
  platform,
  hostMemoryBytes,
  visibleCpuThreads,
  readText = readSystemText
} = {}) {
  if (!Number.isSafeInteger(hostMemoryBytes) || hostMemoryBytes <= 0) {
    throw new TypeError("Host memory must be a positive byte count.");
  }
  const baseCpuThreads = Number.isFinite(visibleCpuThreads) && visibleCpuThreads > 0 ?
    Math.max(1, Math.floor(visibleCpuThreads)) : 1;
  let memoryLimitBytes = null;
  let cpuQuotaCores = null;

  if (platform === "linux") {
    const cgroups = await readOptional(readText, "/proc/self/cgroup");
    const v2Path = findCgroupPath(cgroups, "");
    const memoryV1Path = findCgroupPath(cgroups, "memory");
    const cpuV1Path = findCgroupPath(cgroups, "cpu");
    const [memoryV2, cpuV2] = await Promise.all([
      readFirst(readText, cgroupFilePaths("/sys/fs/cgroup", v2Path, "memory.max")),
      readFirst(readText, cgroupFilePaths("/sys/fs/cgroup", v2Path, "cpu.max"))
    ]);
    memoryLimitBytes = parseCgroupMemoryLimit(memoryV2, hostMemoryBytes);
    cpuQuotaCores = parseCgroupCpuQuota(cpuV2);
    if (memoryLimitBytes === null) {
      const memoryV1 = await readFirst(readText, cgroupFilePaths(
        "/sys/fs/cgroup/memory", memoryV1Path, "memory.limit_in_bytes"
      ));
      memoryLimitBytes = parseCgroupMemoryLimit(memoryV1, hostMemoryBytes);
    }
    if (cpuQuotaCores === null) {
      const [quota, period] = await Promise.all([
        readFirst(readText, cgroupFilePaths("/sys/fs/cgroup/cpu", cpuV1Path, "cpu.cfs_quota_us")),
        readFirst(readText, cgroupFilePaths("/sys/fs/cgroup/cpu", cpuV1Path, "cpu.cfs_period_us"))
      ]);
      cpuQuotaCores = parseCgroupCpuQuota(quota && period ? quota + " " + period : null);
    }
  }

  const totalMemoryBytes = memoryLimitBytes === null ? hostMemoryBytes : memoryLimitBytes;
  const cpuThreads = cpuQuotaCores === null ? baseCpuThreads :
    Math.max(1, Math.min(baseCpuThreads, Math.floor(cpuQuotaCores)));
  return {
    hostRamGb: Math.round(hostMemoryBytes / (1024 ** 3) * 10) / 10,
    totalRamGb: Math.round(totalMemoryBytes / (1024 ** 3) * 10) / 10,
    memorySource: memoryLimitBytes === null ? "system" : "container",
    cpuThreads,
    cpuQuotaCores
  };
}

const runHardwareCommand = promisify(execFile);
const UNKNOWN_GRAPHICS = Object.freeze({
  vendor: null, memoryType: null, reportedVramGb: null, unifiedMemoryGb: null, source: null
});

async function readWindowsGraphicsIds() {
  const { stdout } = await runHardwareCommand("powershell.exe", [
    "-NoProfile", "-NonInteractive", "-Command",
    "(Get-CimInstance -ClassName Win32_VideoController -ErrorAction Stop).PNPDeviceID"
  ], { windowsHide: true, timeout: 1500, maxBuffer: 16 * 1024 });
  return stdout;
}

export async function detectGraphicsProfile({
  platform, architecture, totalRamGb, nvidiaVramGb,
  readText = readSystemText,
  listDrmCards = () => readdir("/sys/class/drm"),
  readWindowsIds = readWindowsGraphicsIds
} = {}) {
  if (platform === "darwin" && architecture === "arm64") {
    return {
      ...UNKNOWN_GRAPHICS, vendor: "apple", memoryType: "unified", source: "apple-silicon",
      unifiedMemoryGb: Number.isFinite(totalRamGb) && totalRamGb > 0 ? totalRamGb : null
    };
  }

  if (Number.isFinite(nvidiaVramGb) && nvidiaVramGb > 0) {
    return {
      ...UNKNOWN_GRAPHICS, vendor: "nvidia", memoryType: "dedicated",
      reportedVramGb: nvidiaVramGb, source: "nvidia-smi"
    };
  }

  if (platform === "win32") {
    const ids = await Promise.resolve().then(readWindowsIds).catch(() => "");
    if (/(?:^|\r?\n)\s*PCI\\VEN_1002(?:&|\s|$)/i.test(ids)) {
      return { ...UNKNOWN_GRAPHICS, vendor: "amd", source: "windows-cim" };
    }
    return { ...UNKNOWN_GRAPHICS };
  }

  if (platform !== "linux") return { ...UNKNOWN_GRAPHICS };
  const entries = await Promise.resolve().then(listDrmCards).catch(() => []);
  const cards = (Array.isArray(entries) ? entries : []).filter(name => /^card\d+$/.test(name)).slice(0, 32);
  const amd = await Promise.all(cards.map(async card => {
    const folder = "/sys/class/drm/" + card + "/device/";
    const vendor = await readOptional(readText, folder + "vendor");
    if (vendor?.trim().toLowerCase() !== "0x1002") return null;
    const raw = await readOptional(readText, folder + "mem_info_vram_total");
    const bytes = /^\d+$/.test(raw?.trim() ?? "") ? Number(raw) : 0;
    return { bytes: Number.isSafeInteger(bytes) && bytes > 0 ? bytes : 0 };
  }));
  const detected = amd.filter(Boolean);
  if (!detected.length) return { ...UNKNOWN_GRAPHICS };
  const largestReportedBytes = Math.max(...detected.map(card => card.bytes));
  return {
    ...UNKNOWN_GRAPHICS, vendor: "amd", source: "linux-drm",
    reportedVramGb: largestReportedBytes ? Math.round(largestReportedBytes / (1024 ** 3) * 10) / 10 : null
  };
}
