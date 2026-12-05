import assert from "node:assert/strict";
import { test } from "node:test";
import { publicDatabaseProfile, validateDatabaseProfile } from "../lib/database-profiles.mjs";

const valid = {
  name: "Local reporting", engine: "postgresql", database: "reports",
  username: "report_reader", password: "test-only-profile-password", accessMode: "read-only"
};

test("database profiles default to loopback and the selected engine port", () => {
  const result = validateDatabaseProfile(valid);
  assert.equal(result.profile.host, "127.0.0.1");
  assert.equal(result.profile.port, 5432);
  assert.equal(result.profile.accessMode, "read-only");
  assert.equal(validateDatabaseProfile({ ...valid, engine: "mysql" }).profile.port, 3306);
});

test("database profiles reject remote hosts and write-capable roles", () => {
  assert.match(validateDatabaseProfile({ ...valid, host: "db.example.com" }).error, /loopback/);
  assert.match(validateDatabaseProfile({ ...valid, accessMode: "read-write" }).error, /read-only/);
  assert.equal(validateDatabaseProfile({ ...valid, host: "::1" }).profile.host, "::1");
});

test("database profiles validate engine, port, names, and credential size", () => {
  assert.match(validateDatabaseProfile({ ...valid, engine: "oracle" }).error, /PostgreSQL or MySQL/);
  assert.match(validateDatabaseProfile({ ...valid, port: 70000 }).error, /port/);
  assert.match(validateDatabaseProfile({ ...valid, database: "" }).error, /Database name/);
  assert.match(validateDatabaseProfile({ ...valid, password: "" }).error, /password/);
});

test("public database profiles never expose credential ciphertext or plaintext", () => {
  const profile = { id: "profile-id", name: "Reporting", engine: "mysql", database: "reports", host: "127.0.0.1", port: 3306, username: "reader", credential: { data: "ciphertext" }, createdAt: "now" };
  const publicProfile = publicDatabaseProfile(profile);
  assert.equal(publicProfile.hasCredential, true);
  assert.equal(Object.hasOwn(publicProfile, "credential"), false);
  assert.equal(JSON.stringify(publicProfile).includes("ciphertext"), false);
});
