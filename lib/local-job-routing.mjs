const FRESH_MS = 60_000;
const MAX_MODELS = 128;

function byteCount(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function normalizeWorkerRoutingProfile(value) {
  const models = [];
  const names = new Set();
  const supplied = Array.isArray(value?.models) ? value.models.slice(0, MAX_MODELS) : [];
  for (const model of supplied) {
    const name = typeof model?.name === "string" ? model.name.trim() : "";
    if (!name || name.length > 160 || /[\s\u0000-\u001f\u007f]/u.test(name) || names.has(name)) continue;
    names.add(name);
    models.push({ name, sizeBytes: byteCount(model.sizeBytes) });
  }
  return {
    available: value?.available === true,
    models,
    memoryBudgetBytes: byteCount(value?.memoryBudgetBytes)
  };
}

function canonicalModelName(name) {
  const normalized = name.trim().toLowerCase();
  return normalized.slice(normalized.lastIndexOf("/") + 1).includes(":") ? normalized : normalized + ":latest";
}

function fresh(timestamp, nowMs) {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) && time <= nowMs && nowMs - time < FRESH_MS;
}

function pickInstalledModel(profile, requestedModel) {
  const requested = requestedModel ? canonicalModelName(requestedModel) : null;
  const candidates = profile.models
    .filter(model => !requested || canonicalModelName(model.name) === requested)
    .map(model => ({
      ...model,
      measuredFit: Boolean(profile.memoryBudgetBytes && model.sizeBytes),
      fits: !profile.memoryBudgetBytes || !model.sizeBytes || model.sizeBytes <= profile.memoryBudgetBytes
    }))
    .filter(model => model.fits);
  candidates.sort((a, b) => Number(b.measuredFit) - Number(a.measuredFit) ||
    (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0) || a.name.localeCompare(b.name));
  return candidates[0] || null;
}

export function chooseWorkerForJob(devices, jobs, { requestedModel = "", nowMs = Date.now() } = {}) {
  const workloads = new Map();
  for (const job of jobs) {
    if (job.status !== "queued" && job.status !== "running") continue;
    const load = workloads.get(job.deviceId) || { pendingJobs: 0, weight: 0 };
    load.pendingJobs++;
    load.weight += job.status === "running" ? 2 : 1;
    workloads.set(job.deviceId, load);
  }
  const candidates = [];
  for (const device of devices) {
    if (device.revokedAt || !device.capabilities?.includes("ollama-chat") ||
        !fresh(device.lastSeen, nowMs) || !fresh(device.routingUpdatedAt, nowMs)) continue;
    const profile = normalizeWorkerRoutingProfile(device.routingProfile);
    if (!profile.available) continue;
    const model = pickInstalledModel(profile, requestedModel);
    if (!model) continue;
    const load = workloads.get(device.id) || { pendingJobs: 0, weight: 0 };
    candidates.push({ device, model: model.name, measuredFit: model.measuredFit, ...load });
  }
  candidates.sort((a, b) => Number(b.measuredFit) - Number(a.measuredFit) ||
    a.weight - b.weight || a.device.id.localeCompare(b.device.id));
  return candidates[0] || null;
}
