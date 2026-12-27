import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { acquireDataDirectoryLock } from "../lib/data-directory-lock.mjs";

test("data directory lock rejects a second writer and releases for a later server", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-data-lock-"));
  const dataDir = path.join(root, "data");
  try {
    const first = await acquireDataDirectoryLock(dataDir);
    assert.ok((await readFile(path.join(first.lockPath, "owner.json"), "utf8")).includes('"pid"'));
    await assert.rejects(
      acquireDataDirectoryLock(dataDir),
      error => error.code === "ABSHDY_DATA_DIRECTORY_LOCKED"
    );
    assert.equal(await first.release(), true);
    assert.equal(await first.release(), false);
    const second = await acquireDataDirectoryLock(dataDir);
    assert.equal(await second.release(), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a lock owner cannot release a lock whose ownership token changed", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-data-lock-owner-"));
  try {
    const lock = await acquireDataDirectoryLock(root);
    const ownerPath = path.join(lock.lockPath, "owner.json");
    const owner = JSON.parse(await readFile(ownerPath, "utf8"));
    await writeFile(ownerPath, JSON.stringify({ ...owner, token: "different-owner" }));
    assert.equal(await lock.release(), false);
    assert.equal(JSON.parse(await readFile(ownerPath, "utf8")).token, "different-owner");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("an incomplete owner record fails closed and is never silently reclaimed", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-data-lock-incomplete-"));
  const dataDir = path.join(root, "data");
  const writeFailure = Object.assign(new Error("simulated owner metadata write failure"), { code: "EIO" });
  try {
    await assert.rejects(
      acquireDataDirectoryLock(dataDir, {
        writeOwnerFile: async () => { throw writeFailure; }
      }),
      error => error === writeFailure
    );

    const lockPath = path.join(dataDir, ".abshdy-server.lock");
    await assert.rejects(readFile(path.join(lockPath, "owner.json"), "utf8"), error => error.code === "ENOENT");
    await assert.rejects(
      acquireDataDirectoryLock(dataDir),
      error => error.code === "ABSHDY_DATA_DIRECTORY_LOCKED"
    );
    await rm(lockPath, { recursive: true });
    const recovered = await acquireDataDirectoryLock(dataDir);
    assert.equal(await recovered.release(), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
