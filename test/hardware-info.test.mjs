import assert from "node:assert/strict";
import test from "node:test";
import {
  chooseLocalModelRecommendation, classifyHardwareResources, estimateLocalModelMemoryBudget,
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
