import assert from "node:assert/strict";
import test from "node:test";
import { resolveModelSelection } from "../lib/model-selection.mjs";

const models = [{ name: "small" }, { name: "medium" }, { name: "large" }];

test("saved user choice overrides the hardware recommendation", () => {
  assert.deepEqual(resolveModelSelection({
    models, preferredModel: "small", currentModel: "large", recommendation: "medium"
  }), { model: "small", source: "user", preferredModelAvailable: true });
});

test("current in-session choice is preserved when no saved choice exists", () => {
  assert.deepEqual(resolveModelSelection({
    models, currentModel: "large", recommendation: "medium"
  }), { model: "large", source: "current", preferredModelAvailable: false });
});

test("recommendation is used when no user or current choice is valid", () => {
  assert.deepEqual(resolveModelSelection({
    models, preferredModel: "missing", recommendation: "medium"
  }), { model: "medium", source: "recommendation", preferredModelAvailable: false });
});

test("missing recommendation falls back to the first installed model", () => {
  assert.deepEqual(resolveModelSelection({ models, recommendation: "missing" }), {
    model: "small", source: "fallback", preferredModelAvailable: false
  });
});

test("empty or invalid model lists fail closed to no selection", () => {
  assert.deepEqual(resolveModelSelection({ models: [], recommendation: "small" }), {
    model: "", source: "none", preferredModelAvailable: false
  });
  assert.deepEqual(resolveModelSelection({ models: null }), {
    model: "", source: "none", preferredModelAvailable: false
  });
});
