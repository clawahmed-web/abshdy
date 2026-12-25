import { test } from "node:test";
import assert from "node:assert/strict";
import {
  claimJobLease, ownsJobLease, finishJobLease, reclaimExpiredJobLeases
} from "../lib/worker-job-lease.mjs";

test("a queued job receives one bounded lease", () => {
  const job = { id: "job-1", status: "queued" };
  const lease = claimJobLease(job, "worker-a", 1000, 5000);
  assert.ok(lease?.id);
  assert.equal(lease.workerId, "worker-a");
  assert.equal(lease.expiresAt, 6000);
  assert.equal(job.status, "running");
  assert.equal(claimJobLease(job, "worker-b", 2000, 5000), null);
});

test("an unexpired lease cannot be reclaimed", () => {
  const job = { id: "job-2", status: "queued" };
  const first = claimJobLease(job, "worker-a", 1000, 5000);
  assert.deepEqual(reclaimExpiredJobLeases([job], 5999), []);
  assert.equal(ownsJobLease(job, first.id, "worker-a", 5999), true);
});

test("expired leases are reclaimed and stale owners cannot finish", () => {
  const job = { id: "job-3", status: "queued" };
  const oldLease = claimJobLease(job, "worker-a", 1000, 5000);
  assert.deepEqual(reclaimExpiredJobLeases([job], 6000), ["job-3"]);
  assert.equal(job.status, "queued");
  assert.equal(ownsJobLease(job, oldLease.id, "worker-a", 6000), false);
  const nextLease = claimJobLease(job, "worker-b", 6000, 5000);
  assert.notEqual(nextLease.id, oldLease.id);
  assert.equal(finishJobLease(job, oldLease.id, "worker-a", "completed", 6001), false);
  assert.equal(finishJobLease(job, nextLease.id, "worker-b", "completed", 6001), true);
  assert.equal(job.status, "completed");
  assert.equal("leaseId" in job, false);
});

test("invalid lease parameters and terminal transitions fail closed", () => {
  assert.throws(() => claimJobLease({ status: "queued" }, "", 0, 1000), TypeError);
  assert.throws(() => claimJobLease({ status: "queued" }, "worker", 0, 0), RangeError);
  assert.throws(() => finishJobLease({}, "lease", "worker", "queued"), TypeError);
  assert.throws(() => reclaimExpiredJobLeases(null, 0), TypeError);
});
