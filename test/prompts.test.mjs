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
