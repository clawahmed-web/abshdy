import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { distance, validateManifest, evaluate } from "../scripts/benchmark-handwriting.mjs";

test("edit distance handles Arabic and English substitutions", () => {
  assert.equal(distance(Array.from("كتاب"), Array.from("كتات")), 1);
  assert.equal(distance(["a","b"], ["a"]), 1);
});
test("benchmark rejects overlap, duplicates and incomplete cohorts", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "abshdy-manifest-"));
  try {
    await writeFile(path.join(root,"a.png"), "fixture-a");
    await writeFile(path.join(root,"b.png"), "fixture-b");
    const a = { id:"a", sourceId:"s1", writerId:"w1", documentId:"doc1", image:"a.png", text:"كتاب", license:"test only", category:"arabic", split:"test" };
    const b = { ...a, id:"b", sourceId:"s2", writerId:"w2", image:"b.png", category:"english", text:"book" };
    const expected = { arabic:1, english:1, prescription:0 };
    assert.equal((await validateManifest(root,[a,b],expected)).length,2);
    await assert.rejects(validateManifest(root,[{...a,documentId:""},b],expected), /missing required documentId/);
    await assert.rejects(validateManifest(root,[a,{...b,writerId:"w1",documentId:"doc2",split:"train"}],expected), /writer crosses/);
    await assert.rejects(validateManifest(root,[a,{...b,split:"train"}],expected), /document crosses/);
    await assert.rejects(validateManifest(root,[a,{...b,image:"a.png"}],expected), /duplicate image bytes/);
    await assert.rejects(validateManifest(root,[a,{...b,sourceId:"s1"}],expected), /duplicate id or source/);
    await assert.rejects(validateManifest(root,[a],expected), /Held-out count/);
    await assert.rejects(validateManifest(root,[{...a,category:"prescription"}],expected), /de-identification/);
  } finally { await rm(root,{recursive:true,force:true}); }
});
test("reports aggregate metrics and penalizes failures without exposing transcriptions", async () => {
  const rows = [
    {category:"arabic",split:"test",imagePath:"a",text:"كتاب"},
    {category:"english",split:"test",imagePath:"b",text:"book"},
    {category:"prescription",split:"test",imagePath:"c",text:"dose"},
    {category:"english",split:"train",imagePath:"d",text:"unused"}
  ];
  const result = await evaluate(rows, async file => {
    if (file === "a") return "كتاب";
    if (file === "b") return "boon";
    throw new Error("private");
  });
  assert.equal(result.all.images,3);
  assert.equal(result.all.CER,5/12);
  assert.equal(result.all.WER,2/3);
  assert.equal(result.all.coverage,2/3);
  assert.equal(result.prescription.errors,1);
  assert.equal(result.arabic.exactMatch,1);
  assert.ok(!JSON.stringify(result).includes("كتاب"));
  assert.ok(!JSON.stringify(result).includes("private"));
});
