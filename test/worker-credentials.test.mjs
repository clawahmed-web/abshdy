import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readWorkerCredential, validateWorkerCredential, writeWorkerCredential } from "../lib/worker-credentials.mjs";

const credential = () => ({
  serverUrl: "https://worker.example",
  deviceId: "123e4567-e89b-42d3-a456-426614174000",
  deviceToken: Buffer.alloc(32).toString("base64url"),
  deviceName: "Test worker",
  createdAt: "2026-12-23T10:00:00.000Z"
});

test("validates the exact worker credential shape and token format", () => {
  assert.equal(validateWorkerCredential(credential()).deviceId, credential().deviceId);
  for (const mutate of [
    value => { value.deviceToken = "short"; },
    value => { value.deviceToken = value.deviceToken.slice(0, -1) + "B"; },
    value => { value.deviceId = "../outside"; },
    value => { value.serverUrl = "http://worker.example"; },
    value => { value.deviceName = " "; },
    value => { value.deviceName = "bad\nname"; },
    value => { value.extra = "unexpected"; },
    value => { value.createdAt = "not-a-date"; },
    value => { value.createdAt = "2026-12-23"; }
  ]) {
    const value = credential();
    mutate(value);
    assert.throws(() => validateWorkerCredential(value));
  }
});

test("writes worker credentials atomically with restrictive POSIX permissions", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "abshdy-worker-credential-"));
  const file = path.join(directory, "worker-token.json");
  try {
    await writeWorkerCredential(file, credential());
    assert.deepEqual(await readWorkerCredential(file), credential());
    const names = await readdir(directory);
    assert.deepEqual(names, ["worker-token.json"]);
    if (process.platform !== "win32") {
      assert.equal((await stat(file)).mode & 0o777, 0o600);
    }
    await writeWorkerCredential(file, { ...credential(), deviceName: "Updated worker" });
    assert.equal((await readWorkerCredential(file)).deviceName, "Updated worker");
    assert.deepEqual(await readdir(directory), ["worker-token.json"]);
    const stored = await readFile(file, "utf8");
    assert.match(stored, /"deviceToken"/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects malformed or truncated credential files without returning partial data", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "abshdy-worker-credential-"));
  const file = path.join(directory, "worker-token.json");
  try {
    await writeFile(file, "{", "utf8");
    await assert.rejects(readWorkerCredential(file), /missing or unreadable/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("cleans the temporary credential file when atomic replacement fails", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "abshdy-worker-credential-"));
  const targetDirectory = path.join(directory, "worker-token.json");
  try {
    await mkdir(targetDirectory);
    await assert.rejects(writeWorkerCredential(targetDirectory, credential()), /Could not safely save/);
    assert.deepEqual(await readdir(directory), ["worker-token.json"]);
    assert.deepEqual(await readdir(targetDirectory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
