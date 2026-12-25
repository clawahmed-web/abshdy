import assert from "node:assert/strict";
import { test } from "node:test";
import { localOllamaBase } from "../lib/local-ollama-url.mjs";

test("local Ollama URL accepts only literal HTTP loopback endpoints", () => {
  assert.equal(localOllamaBase("http://127.0.0.1:11434/"), "http://127.0.0.1:11434");
  assert.equal(localOllamaBase("http://[::1]:11434"), "http://[::1]:11434");
  for (const value of [
    "https://127.0.0.1:11434", "http://localhost:11434", "http://10.0.0.2:11434",
    "http://provider.example", "http://user:secret@127.0.0.1:11434",
    "http://127.0.0.1:11434/prefix", "http://127.0.0.1:11434/?token=x",
    "http://127.0.0.1:11434/#fragment", "not a URL"
  ]) assert.throws(() => localOllamaBase(value), /loopback|local/);
});
