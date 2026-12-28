import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile, stat, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { inspectDataDirectoryLock } from "../lib/data-directory-lock-inspection.mjs";

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-lock-inspect-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("lock inspection reports absent without creating the data directory", async t => {
  const root = await fixture(t);
  const dataDir = path.join(root, "missing");
  assert.equal((await inspectDataDirectoryLock(dataDir)).state, "absent");
});

test("lock inspection identifies an incomplete lock without modifying it", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  assert.equal((await inspectDataDirectoryLock(root)).state, "incomplete");
  assert.equal((await stat(lockPath)).isDirectory(), true);
});

test("lock inspection reports malformed owner JSON without exposing or changing it", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  const ownerPath = path.join(lockPath, "owner.json");
  await writeFile(ownerPath, "{broken");
  assert.equal((await inspectDataDirectoryLock(root)).state, "malformed-owner-record");
  assert.equal(await readFile(ownerPath, "utf8"), "{broken");
});

test("lock inspection returns safe metadata but never infers process liveness", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  await writeFile(path.join(lockPath, "owner.json"), JSON.stringify({
    version: 1, token: "0123456789abcdef", pid: 424242,
    hostname: "fixture-host", startedAt: "2026-12-27T00:00:00.000Z"
  }));
  const result = await inspectDataDirectoryLock(root);
  assert.equal(result.state, "owner-record-present");
  assert.equal(result.owner.pid, 424242);
  assert.equal("token" in result.owner, false);
  assert.equal(result.automaticRecoveryAllowed, false);
});

test("lock inspection refuses a symlink in place of the lock directory", async t => {
  const root = await fixture(t);
  const target = path.join(root, "target");
  await mkdir(target);
  await symlink(target, path.join(root, ".abshdy-server.lock"));
  assert.equal((await inspectDataDirectoryLock(root)).state, "unsafe-lock-path");
});

test("lock inspection classifies structurally invalid owner metadata", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  await writeFile(path.join(lockPath, "owner.json"), JSON.stringify({
    version: 1, token: "short", pid: -1, hostname: "", startedAt: "not-a-date"
  }));
  assert.equal((await inspectDataDirectoryLock(root)).state, "invalid-owner-record");
});

test("lock inspection rejects a symlinked owner record without reading its target", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  const target = path.join(root, "outside-owner.json");
  await writeFile(target, JSON.stringify({
    version: 1, token: "0123456789abcdef", pid: 424242,
    hostname: "outside", startedAt: "2026-12-27T00:00:00.000Z"
  }));
  await symlink(target, path.join(lockPath, "owner.json"));
  assert.equal((await inspectDataDirectoryLock(root)).state, "unsafe-owner-record");
  assert.equal((await readFile(target, "utf8")).includes("0123456789abcdef"), true);
});

test("lock inspection rejects oversized owner metadata before parsing", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  await writeFile(path.join(lockPath, "owner.json"), " ".repeat(16 * 1024 + 1));
  assert.equal((await inspectDataDirectoryLock(root)).state, "oversized-owner-record");
});


test("lock inspection accepts a valid owner record exactly at the 16 KiB limit", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  const owner = {
    version: 1, token: "0123456789abcdef", pid: 424242,
    hostname: "fixture-host", startedAt: "2026-12-27T00:00:00.000Z"
  };
  const json = JSON.stringify(owner);
  const limit = 16 * 1024;
  const paddingBytes = limit - Buffer.byteLength(json, "utf8");
  assert.ok(paddingBytes >= 0);
  const record = json + " ".repeat(paddingBytes);
  assert.equal(Buffer.byteLength(record, "utf8"), limit);
  await writeFile(path.join(lockPath, "owner.json"), record);
  const result = await inspectDataDirectoryLock(root);
  assert.equal(result.state, "owner-record-present");
  assert.equal(result.owner.pid, owner.pid);
  assert.equal("token" in result.owner, false);
});


test("lock inspection accepts a valid owner record exactly at the 16 KiB limit", async t => {
  const root = await fixture(t);
  const lockPath = path.join(root, ".abshdy-server.lock");
  await mkdir(lockPath);
  const owner = {
    version: 1, token: "0123456789abcdef", pid: 424242,
    hostname: "fixture-host", startedAt: "2026-12-27T00:00:00.000Z"
  };
  const json = JSON.stringify(owner);
  const limit = 16 * 1024;
  const paddingBytes = limit - Buffer.byteLength(json, "utf8");
  assert.ok(paddingBytes >= 0);
  const record = json + " ".repeat(paddingBytes);
  assert.equal(Buffer.byteLength(record, "utf8"), limit);
  await writeFile(path.join(lockPath, "owner.json"), record);
  const result = await inspectDataDirectoryLock(root);
  assert.equal(result.state, "owner-record-present");
  assert.equal(result.owner.pid, owner.pid);
  assert.equal("token" in result.owner, false);
});
