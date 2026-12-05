import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSandboxCleanupArgs, buildSandboxPlan } from "../server.mjs";

test("JavaScript sandbox plan is non-root, offline, read-only, and resource-bounded", () => {
  const source = "console.log('safe input')";
  const plan = buildSandboxPlan("javascript", source);
  assert.equal(plan.image, "node:20-alpine");
  assert.match(plan.containerName, /^abshdy-[0-9a-f-]{36}$/);
  assert.deepEqual(plan.args.slice(0, 8), [
    "run", "--rm", "--name", plan.containerName, "--pull=never", "-i", "--network=none", "--read-only"
  ]);
  for (const flag of [
    "--read-only", "--cap-drop=ALL", "--security-opt=no-new-privileges", "--memory=128m",
    "--cpus=0.5", "--pids-limit=32", "--user=65534:65534", "--tmpfs=/tmp:rw,noexec,nosuid,size=16m"
  ]) assert.ok(plan.args.includes(flag), `missing Docker limit ${flag}`);
  assert.deepEqual(plan.args.slice(-3), ["node", "--disable-proto=throw", "-"]);
  assert.equal(plan.stdin, source);
  assert.equal(plan.args.includes(source), false);
  assert.equal(plan.timeoutMs, 7000);
  assert.equal(plan.maxBuffer, 96 * 1024);
});

test("Python sandbox plan uses isolated interpreter flags and bounded Docker settings", () => {
  const source = "print('safe input')";
  const plan = buildSandboxPlan("python", source);
  assert.equal(plan.image, "python:3.12-alpine");
  for (const flag of [
    "--network=none", "--read-only", "--cap-drop=ALL", "--security-opt=no-new-privileges",
    "--memory=128m", "--cpus=0.5", "--pids-limit=32", "--user=65534:65534",
    "--tmpfs=/tmp:rw,noexec,nosuid,size=16m"
  ]) assert.ok(plan.args.includes(flag), `missing Docker limit ${flag}`);
  assert.deepEqual(plan.args.slice(-5), ["python", "-I", "-S", "-c", source]);
  assert.equal(plan.stdin, undefined);
  assert.equal(plan.timeoutMs, 7000);
  assert.equal(plan.maxBuffer, 96 * 1024);
});

test("sandbox plan rejects unsupported languages before invoking Docker", () => {
  assert.throws(() => buildSandboxPlan("shell", "echo unsafe"), error => error.status === 400);
});

test("sandbox plan assigns a unique container name so timed-out runs can be removed", () => {
  const first = buildSandboxPlan("javascript", "1 + 1");
  const second = buildSandboxPlan("javascript", "1 + 1");
  assert.notEqual(first.containerName, second.containerName);
  assert.ok(first.args.includes(first.containerName));
  assert.ok(second.args.includes(second.containerName));
});

test("sandbox plan only accepts generated-format container names", () => {
  const id = "abshdy-12345678-1234-4234-9234-123456789abc";
  assert.equal(buildSandboxPlan("javascript", "1 + 1", id).containerName, id);
  assert.throws(() => buildSandboxPlan("javascript", "1 + 1", "attacker-name"), error => error.status === 400);
});

test("timeout cleanup force-removes only a generated Abshdy container", () => {
  const id = "abshdy-12345678-1234-4234-9234-123456789abc";
  assert.deepEqual(buildSandboxCleanupArgs(id), ["rm", "--force", id]);
  assert.throws(() => buildSandboxCleanupArgs("--all"), error => error.status === 400);
});
