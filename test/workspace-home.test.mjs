import test from "node:test";
import assert from "node:assert/strict";
import { workspacePreferences, workspaceStatus, workspaceView, safeReadPreferences, safeSavePreferences } from "../web/workspace-home.js";
test("workspace appearance accepts only known values", () => {
  assert.deepEqual(workspacePreferences({ avatar:"cat", palette:"violet", motion:false, token:"secret" }), { avatar:"cat",palette:"violet",motion:false });
  assert.deepEqual(workspacePreferences({ avatar:"<script>", palette:"other", motion:"false" }), { avatar:"robot",palette:"midnight",motion:true });
});
test("workspace reflects actual local engine status and auth", () => {
  assert.equal(workspaceStatus({ authenticated:false, online:true, modelCount:2,busy:true }),"locked");
  assert.equal(workspaceStatus({ authenticated:true, online:true, modelCount:2,busy:true }),"thinking");
  assert.equal(workspaceStatus({ authenticated:true, online:false, modelCount:2 }),"offline");
  assert.equal(workspaceStatus({ authenticated:true, online:true, modelCount:0 }),"noModel");
  assert.equal(workspaceStatus({ authenticated:true, online:true, modelCount:2 }),"ready");
});
test("workspace navigation protects owner-only view", () => {
  assert.equal(workspaceView("admin",false),"home");
  assert.equal(workspaceView("admin",true),"admin");
  assert.equal(workspaceView("studio",false),"studio");
  assert.equal(workspaceView("../../unsafe",true),"home");
});
test("appearance storage tolerates blocked or malformed storage", () => {
  const denied={ getItem(){throw Error("denied")}, setItem(){throw Error("denied")} };
  assert.equal(safeReadPreferences(denied).avatar,"robot");
  assert.equal(safeSavePreferences(denied,{avatar:"cat"}),false);
  let stored;
  const memory={getItem(){return stored},setItem(key,value){stored=value}};
  assert.equal(safeSavePreferences(memory,{avatar:"fox",palette:"graphite",motion:false}),true);
  assert.deepEqual(safeReadPreferences(memory),{avatar:"fox",palette:"graphite",motion:false});
  stored="{bad";assert.equal(safeReadPreferences(memory).avatar,"robot");
});
