import assert from "node:assert/strict";
import test from "node:test";
import {
  detectGraphicsProfile, chooseLocalModelRecommendation, classifyHardwareResources, estimateLocalModelMemoryBudget,
  getHardwareResources, getNvidiaVramGb, parseCgroupCpuQuota, parseCgroupMemoryLimit,
  parseNvidiaSmiMemoryGb
} from "../lib/hardware-info.mjs";

const GiB = 1024 ** 3;

test("hardware profiles keep RAM classification separate from TripoSR VRAM guidance", () => {
  const fourGbGpu = classifyHardwareResources(16, 4);
  assert.equal(fourGbGpu.profile, "high-memory");
  assert.equal(fourGbGpu.imageToMeshProfile, "below-reference");
  assert.equal(fourGbGpu.imageToMeshRamConstrained, false);

  assert.equal(classifyHardwareResources(8, 6).profile, "balanced");
  assert.equal(classifyHardwareResources(8, 6).imageToMeshProfile, "reference-or-higher");
  assert.equal(classifyHardwareResources(16, 8).profile, "high-vram");
  assert.equal(classifyHardwareResources(16, null).imageToMeshProfile, "unknown");
  assert.equal(classifyHardwareResources(7.9, 4).imageToMeshRamConstrained, true);
  assert.equal(classifyHardwareResources(0, 0).profile, "low-end");
});

test("model fit advice exposes a conservative memory basis and headroom", () => {
  const gpu = estimateLocalModelMemoryBudget({ vramGb: 4, totalRamGb: 16 });
  assert.equal(gpu.basis, "gpu-vram");
  assert.equal(gpu.budgetBytes, Math.floor(4 * 0.8 * GiB));
  assert.equal(gpu.headroomPercent, 20);
  assert.equal(gpu.advisory, true);

  const system = estimateLocalModelMemoryBudget({ vramGb: null, totalRamGb: 16 });
  assert.equal(system.basis, "system-ram");
  assert.equal(system.budgetBytes, Math.floor(16 * 0.35 * GiB));
  assert.equal(system.headroomPercent, 65);
  assert.deepEqual(estimateLocalModelMemoryBudget({}), {
    basis: "unknown", budgetBytes: 0, headroomPercent: 0, advisory: true
  });
});

test("model recommendation chooses the largest installed model under the advisory ceiling", () => {
  const models = [
    { name: "medium", sizeBytes: 3 * GiB },
    { name: "small", sizeBytes: 2 * GiB },
    { name: "too-large", sizeBytes: 5 * GiB },
    { name: "unknown", sizeBytes: 0 }
  ];
  assert.equal(chooseLocalModelRecommendation(models, 4 * GiB), models[0]);
  assert.equal(chooseLocalModelRecommendation(models, 0), null);
  assert.equal(models[0].name, "medium", "the source model list is not reordered");
});

test("cgroup v2 limits cap reported RAM and CPU threads", async () => {
  const values = new Map([
    ["/sys/fs/cgroup/memory.max", String(8 * GiB)],
    ["/sys/fs/cgroup/cpu.max", "150000 100000"]
  ]);
  const result = await getHardwareResources({
    platform: "linux", hostMemoryBytes: 16 * GiB, visibleCpuThreads: 8,
    readText: async path => {
      if (!values.has(path)) throw new Error("not mounted");
      return values.get(path);
    }
  });
  assert.equal(result.hostRamGb, 16);
  assert.equal(result.totalRamGb, 8);
  assert.equal(result.memorySource, "container");
  assert.equal(result.cpuQuotaCores, 1.5);
  assert.equal(result.cpuThreads, 1);
});

test("nested cgroup v2 paths use the running process limits", async () => {
  const values = new Map([
    ["/proc/self/cgroup", "0::/user.slice/user-1000.slice/app.scope"],
    ["/sys/fs/cgroup/user.slice/user-1000.slice/app.scope/memory.max", String(4 * GiB)],
    ["/sys/fs/cgroup/user.slice/user-1000.slice/app.scope/cpu.max", "200000 100000"],
    ["/sys/fs/cgroup/memory.max", String(12 * GiB)],
    ["/sys/fs/cgroup/cpu.max", "max 100000"]
  ]);
  const result = await getHardwareResources({
    platform: "linux", hostMemoryBytes: 16 * GiB, visibleCpuThreads: 8,
    readText: async path => {
      if (!values.has(path)) throw new Error("not mounted");
      return values.get(path);
    }
  });
  assert.equal(result.totalRamGb, 4);
  assert.equal(result.cpuQuotaCores, 2);
  assert.equal(result.cpuThreads, 2);
});

test("cgroup v1 limits are used when v2 files are unavailable", async () => {
  const values = new Map([
    ["/sys/fs/cgroup/memory/memory.limit_in_bytes", String(10 * GiB)],
    ["/sys/fs/cgroup/cpu/cpu.cfs_quota_us", "250000"],
    ["/sys/fs/cgroup/cpu/cpu.cfs_period_us", "100000"]
  ]);
  const result = await getHardwareResources({
    platform: "linux", hostMemoryBytes: 16 * GiB, visibleCpuThreads: 8,
    readText: async path => {
      if (!values.has(path)) throw new Error("not mounted");
      return values.get(path);
    }
  });
  assert.equal(result.totalRamGb, 10);
  assert.equal(result.memorySource, "container");
  assert.equal(result.cpuQuotaCores, 2.5);
  assert.equal(result.cpuThreads, 2);
});

test("unlimited, invalid, and larger-than-host limits fall back to system resources", async () => {
  assert.equal(parseCgroupMemoryLimit("max", 16 * GiB), null);
  assert.equal(parseCgroupMemoryLimit(String(16 * GiB), 16 * GiB), null);
  assert.equal(parseCgroupMemoryLimit("not-a-number", 16 * GiB), null);
  assert.equal(parseCgroupCpuQuota("max 100000"), null);
  assert.equal(parseCgroupCpuQuota("-1 100000"), null);
  const result = await getHardwareResources({
    platform: "linux", hostMemoryBytes: 16 * GiB, visibleCpuThreads: 4,
    readText: async path => path.endsWith("memory.max") ? "max" : "max 100000"
  });
  assert.equal(result.totalRamGb, 16);
  assert.equal(result.memorySource, "system");
  assert.equal(result.cpuThreads, 4);
  assert.equal(result.cpuQuotaCores, null);
});

test("non-Linux detection uses host RAM and does not read Linux cgroup files", async () => {
  let reads = 0;
  const result = await getHardwareResources({
    platform: "win32", hostMemoryBytes: 16 * GiB, visibleCpuThreads: 6,
    readText: async () => { reads++; throw new Error("must not read cgroups"); }
  });
  assert.equal(reads, 0);
  assert.equal(result.totalRamGb, 16);
  assert.equal(result.memorySource, "system");
  assert.equal(result.cpuThreads, 6);
  assert.equal(result.cpuQuotaCores, null);
});

test("NVIDIA VRAM parsing converts MiB to GiB and chooses the largest adapter", () => {
  assert.equal(parseNvidiaSmiMemoryGb("4096\n8192\n"), 8);
  assert.equal(parseNvidiaSmiMemoryGb("4096\n"), 4);
});

test("NVIDIA VRAM parsing reports unknown for missing, invalid, or failed probes", () => {
  assert.equal(parseNvidiaSmiMemoryGb(""), null);
  assert.equal(parseNvidiaSmiMemoryGb("memory.total [MiB]\n0\n-1"), null);
  assert.equal(getNvidiaVramGb({ status: 1, stdout: "4096" }), null);
  assert.equal(getNvidiaVramGb({ status: null, stdout: "4096", error: new Error("missing") }), null);
  assert.equal(getNvidiaVramGb({ status: 0, stdout: "4096" }), 4);
});

test("Apple Silicon reports shared memory without inventing dedicated VRAM", async () => {
  const graphics = await detectGraphicsProfile({ platform: "darwin", architecture: "arm64", totalRamGb: 24 });
  assert.deepEqual(graphics, {
    vendor: "apple", memoryType: "unified", reportedVramGb: null, unifiedMemoryGb: 24, source: "apple-silicon"
  });
});

test("AMD Linux uses the largest reported VRAM without assuming memory architecture", async () => {
  const data = {
    "/sys/class/drm/card0/device/vendor": "0x1002\n",
    "/sys/class/drm/card0/device/mem_info_vram_total": "8589934592\n",
    "/sys/class/drm/card1/device/vendor": "0x1002\n",
    "/sys/class/drm/card1/device/mem_info_vram_total": "17179869184\n",
    "/sys/class/drm/card2/device/vendor": "0x8086\n"
  };
  const graphics = await detectGraphicsProfile({
    platform: "linux", listDrmCards: async () => ["card0", "card1", "card2", "card1-DP-1", "renderD128"],
    readText: async file => data[file] ?? null
  });
  assert.deepEqual(graphics, {
    vendor: "amd", memoryType: null, reportedVramGb: 16, unifiedMemoryGb: null, source: "linux-drm"
  });
});

test("Windows detects AMD from PCI IDs and leaves unmeasured VRAM unknown", async () => {
  const graphics = await detectGraphicsProfile({
    platform: "win32", readWindowsIds: async () => "ROOT\\DISPLAY\\0000\r\nPCI\\VEN_1002&DEV_744C&SUBSYS_00000000"
  });
  assert.deepEqual(graphics, {
    vendor: "amd", memoryType: null, reportedVramGb: null, unifiedMemoryGb: null, source: "windows-cim"
  });
  const unknown = await detectGraphicsProfile({ platform: "win32", readWindowsIds: async () => { throw Error("not available"); } });
  assert.equal(unknown.vendor, null);
});

test("measured NVIDIA VRAM takes precedence on supported hosts", async () => {
  const graphics = await detectGraphicsProfile({
    platform: "linux", nvidiaVramGb: 6, listDrmCards: () => assert.fail("should use measured NVIDIA data")
  });
  assert.deepEqual(graphics, {
    vendor: "nvidia", memoryType: "dedicated", reportedVramGb: 6, unifiedMemoryGb: null, source: "nvidia-smi"
  });
});


test("low-end and high-end hardware fixtures select only models within the advisory ceiling", () => {
  const installed = [
    { name: "tiny", sizeBytes: 2 * GiB },
    { name: "compact", sizeBytes: 3 * GiB },
    { name: "boundary-plus", sizeBytes: Math.floor(3.2 * GiB) + 1 },
    { name: "large", sizeBytes: 9 * GiB },
    { name: "high-boundary-plus", sizeBytes: Math.floor(9.6 * GiB) + 1 }
  ];

  const low = estimateLocalModelMemoryBudget({ vramGb: 4, totalRamGb: 16 });
  assert.equal(low.basis, "gpu-vram");
  assert.equal(chooseLocalModelRecommendation(installed, low.budgetBytes)?.name, "compact");

  const high = estimateLocalModelMemoryBudget({ vramGb: 12, totalRamGb: 32 });
  assert.equal(high.basis, "gpu-vram");
  assert.equal(chooseLocalModelRecommendation(installed, high.budgetBytes)?.name, "large");

  const ramFallback = estimateLocalModelMemoryBudget({ vramGb: null, totalRamGb: 32 });
  assert.equal(ramFallback.basis, "system-ram");
  assert.equal(chooseLocalModelRecommendation(installed, ramFallback.budgetBytes)?.name, "high-boundary-plus", "the larger RAM fallback budget admits the next model above the GPU-only ceiling");
  assert.equal(chooseLocalModelRecommendation(installed, 0), null);
  assert.deepEqual(installed.map(model => model.name), ["tiny", "compact", "boundary-plus", "large", "high-boundary-plus"]);
});


test("low-RAM fixtures use the conservative system-memory budget", () => {
  const installed = [
    { name: "tiny-q4", sizeBytes: 1.8 * GiB },
    { name: "compact-q4", sizeBytes: 2.75 * GiB },
    { name: "balanced-q4", sizeBytes: 3.1 * GiB }
  ];
  const low = estimateLocalModelMemoryBudget({ totalRamGb: 8, vramGb: null });
  assert.equal(low.basis, "system-ram");
  assert.equal(chooseLocalModelRecommendation(installed, low.budgetBytes)?.name, "compact-q4");
  const veryLow = estimateLocalModelMemoryBudget({ totalRamGb: 6, vramGb: null });
  assert.equal(veryLow.basis, "system-ram");
  assert.equal(chooseLocalModelRecommendation(installed, veryLow.budgetBytes)?.name, "tiny-q4");
});

test("GPU fixtures prefer VRAM over host RAM and enforce exact fit boundaries", () => {
  const installed = [
    { name: "small", sizeBytes: 2.4 * GiB },
    { name: "edge-fit", sizeBytes: Math.floor(3.2 * GiB) },
    { name: "one-byte-over", sizeBytes: Math.floor(3.2 * GiB) + 1 },
    { name: "large", sizeBytes: 8.5 * GiB }
  ];
  const lowVram = estimateLocalModelMemoryBudget({ totalRamGb: 64, vramGb: 4 });
  assert.equal(lowVram.basis, "gpu-vram");
  assert.equal(chooseLocalModelRecommendation(installed, lowVram.budgetBytes)?.name, "edge-fit");
  const highVram = estimateLocalModelMemoryBudget({ totalRamGb: 8, vramGb: 12 });
  assert.equal(highVram.basis, "gpu-vram");
  assert.equal(chooseLocalModelRecommendation(installed, highVram.budgetBytes)?.name, "large");
  assert.equal(installed[2].sizeBytes > lowVram.budgetBytes, true);
});

test("unknown hardware and malformed model metadata fail closed", () => {
  const unknown = estimateLocalModelMemoryBudget({});
  assert.equal(chooseLocalModelRecommendation([{ name: "model", sizeBytes: GiB }], unknown.budgetBytes), null);
  assert.equal(chooseLocalModelRecommendation([
    null, {}, { name: "nan", sizeBytes: Number.NaN },
    { name: "negative", sizeBytes: -GiB }, { name: "zero", sizeBytes: 0 }
  ], 10 * GiB), null);
  assert.equal(chooseLocalModelRecommendation("not-a-list", 10 * GiB), null);
  assert.equal(chooseLocalModelRecommendation([{ name: "model", sizeBytes: GiB }], Infinity), null);
});
