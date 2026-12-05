import assert from "node:assert/strict";
import { test } from "node:test";
import { getModePrompt } from "../lib/prompts.mjs";

test("code mode requires the user's language and natural Egyptian Arabic", () => {
  const prompt = getModePrompt("code");
  assert.match(prompt, /Reply in the language the user used/);
  assert.match(prompt, /clear natural Egyptian Arabic/);
  assert.match(prompt, /clear English/);
});

test("code mode asks for material assumptions and explains the solution", () => {
  const prompt = getModePrompt("code");
  assert.match(prompt, /state important assumptions/);
  assert.match(prompt, /explain the key steps/);
  assert.match(prompt, /Do not invent APIs, schemas/);
});

test("code mode distinguishes sample code from verified execution", () => {
  const prompt = getModePrompt("code");
  assert.match(prompt, /Mark sample code and SQL as examples/);
  assert.match(prompt, /Never claim that code was run/);
  assert.match(prompt, /State when an example is untested/);
});

test("code mode treats production SQL and migrations as destructive", () => {
  const prompt = getModePrompt("code");
  assert.match(prompt, /prefer read-only inspection first/);
  assert.match(prompt, /backup\/rollback considerations/);
  assert.match(prompt, /ask for explicit confirmation/);
});

test("code mode uses secret placeholders and leaves other modes unchanged", () => {
  assert.match(getModePrompt("code"), /Use placeholders in examples/);
  assert.match(getModePrompt("vision"), /Do not infer hidden details/);
  assert.match(getModePrompt("chat"), /Be accurate and disclose uncertainty/);
});

test("DBA mode does not assume a live database connection", () => {
  const prompt = getModePrompt("dba");
  assert.match(prompt, /Assume there is no live database connection/);
  assert.match(prompt, /Never claim to have inspected a database/);
  assert.match(prompt, /Work only from schema, sample rows, plans, and errors the user provides/);
});

test("DBA mode asks for dialect/schema and prefers safe read-only inspection", () => {
  const prompt = getModePrompt("dba");
  assert.match(prompt, /database engine and version/);
  assert.match(prompt, /Ask for the relevant schema/);
  assert.match(prompt, /Prefer read-only catalog queries and SELECT examples/);
  assert.match(prompt, /do not use EXPLAIN ANALYZE unless the user confirms/);
});

test("DBA mode explains production risks and labels SQL as unexecuted", () => {
  const prompt = getModePrompt("dba");
  assert.match(prompt, /verified backup and rollback plan/);
  assert.match(prompt, /requiring explicit confirmation for production/);
  assert.match(prompt, /Mark SQL as unexecuted examples/);
});
