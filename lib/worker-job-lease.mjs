import { randomUUID } from "node:crypto";

export const DEFAULT_WORKER_LEASE_MS = 60_000;

export function claimJobLease(job, workerId, now = Date.now(), leaseMs = DEFAULT_WORKER_LEASE_MS) {
  if (!job || typeof job !== "object" || !workerId || typeof workerId !== "string") {
    throw new TypeError("A job and worker identity are required.");
  }
  if (!Number.isSafeInteger(now) || now < 0 ||
      !Number.isSafeInteger(leaseMs) || leaseMs < 1 || leaseMs > 15 * 60_000) {
    throw new RangeError("Invalid lease clock or duration.");
  }
  const expired = job.status === "running" &&
    Number.isSafeInteger(job.leaseExpiresAt) && job.leaseExpiresAt <= now;
  if (job.status !== "queued" && !expired) return null;
  const lease = {
    id: randomUUID(),
    workerId,
    expiresAt: now + leaseMs
  };
  job.status = "running";
  job.leaseId = lease.id;
  job.leaseWorkerId = workerId;
  job.leaseExpiresAt = lease.expiresAt;
  job.startedAt = new Date(now).toISOString();
  return lease;
}

export function ownsJobLease(job, leaseId, workerId, now = Date.now()) {
  return Boolean(job && job.status === "running" &&
    typeof leaseId === "string" && leaseId.length > 0 &&
    job.leaseId === leaseId && job.leaseWorkerId === workerId &&
    Number.isSafeInteger(job.leaseExpiresAt) && job.leaseExpiresAt > now);
}

export function finishJobLease(job, leaseId, workerId, status, now = Date.now()) {
  if (!["completed", "failed"].includes(status)) {
    throw new TypeError("A lease can only finish as completed or failed.");
  }
  if (!ownsJobLease(job, leaseId, workerId, now)) return false;
  job.status = status;
  job.completedAt = new Date(now).toISOString();
  delete job.leaseId;
  delete job.leaseWorkerId;
  delete job.leaseExpiresAt;
  return true;
}

export function reclaimExpiredJobLeases(jobs, now = Date.now()) {
  if (!Array.isArray(jobs) || !Number.isSafeInteger(now) || now < 0) {
    throw new TypeError("A jobs array and valid clock are required.");
  }
  const reclaimed = [];
  for (const job of jobs) {
    if (job?.status !== "running" ||
        !Number.isSafeInteger(job.leaseExpiresAt) ||
        job.leaseExpiresAt > now) continue;
    job.status = "queued";
    delete job.leaseId;
    delete job.leaseWorkerId;
    delete job.leaseExpiresAt;
    delete job.startedAt;
    reclaimed.push(job.id);
  }
  return reclaimed;
}
