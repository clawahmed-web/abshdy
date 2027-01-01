import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { startServer } from "../server.mjs";

// Real browser and Abshdy server, deterministic loopback-only Ollama fixture.
const scratch=await mkdtemp(path.join(tmpdir(),"abshdy-browser-"));
const evidence=path.resolve("dist/browser-qa");
await mkdir(evidence,{recursive:true});
let available=true, engineRequests=0;
const fixture=createServer(async(req,res)=>{
  if(req.url==="/api/tags"){
    res.writeHead(available?200:503,{"content-type":"application/json"});
    res.end(JSON.stringify(available?{models:[{name:"fixture:local",size:100000000}]}:{error:"fixture offline"}));return;
  }
  if(req.url==="/api/chat" && req.method==="POST"){
    let body="";for await(const chunk of req)body+=chunk;
    const data=JSON.parse(body);engineRequests++;
    assert.equal(data.model,"fixture:local");
    assert(data.messages.some(m=>m.content==="Browser QA message"));
    res.writeHead(200,{"content-type":"application/x-ndjson"});
    res.end(JSON.stringify({message:{role:"assistant",content:"Verified fixture reply"},done:true})+"\n");return;
  }
  res.writeHead(404);res.end();
});
await new Promise(resolve=>fixture.listen(0,"127.0.0.1",resolve));
process.env.OLLAMA_URL="http://127.0.0.1:"+fixture.address().port;
let app,browser;
const errors=[];
try {
  app=await startServer({host:"127.0.0.1",port:0,dataDir:scratch});
  const url="http://127.0.0.1:"+app.address.port;
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:"block",reducedMotion:"reduce"});
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url);
  await page.locator("#auth-screen").waitFor({state:"visible"});
  assert.equal(await page.locator("#app-shell").evaluate(el=>el.inert),true);
  const setup=await context.request.post(url+"/api/auth/setup",{data:{username:"browserqa",name:"Browser QA",password:"test-only-browser-qa-password"}});
  assert.equal(setup.status(),201);
  await page.reload();
  await page.locator("#view-home").waitFor({state:"visible"});
  await page.locator('#app-shell:not([inert]) #workspace-model:text-is("fixture:local")').waitFor({state:"visible"});
  assert.equal(await page.locator("#workspace-admin").isVisible(),true);
  await page.locator("#language-toggle").click();
  await page.locator('html[lang="en"]').waitFor({state:"attached"});
  await page.locator('#workspace-engine:has-text("available")').waitFor({state:"visible"});
  await page.locator("#workspace-character").selectOption("cat");
  await page.locator("#workspace-palette").selectOption("violet");
  await page.locator("#workspace-motion").uncheck();
  assert.equal(await page.locator("#workspace-avatar").getAttribute("data-character"),"cat");
  await page.reload();
  await page.locator('#app-shell:not([inert]) #workspace-model:text-is("fixture:local")').waitFor({state:"visible"});
  assert.equal(await page.locator("#workspace-character").inputValue(),"cat");
  assert.equal(await page.locator("#workspace-palette").inputValue(),"violet");
  assert.equal(await page.locator("#workspace-motion").isChecked(),false);
  await page.keyboard.press("Tab");
  const keyboardFocus=await page.evaluate(()=>({tag:document.activeElement?.tagName,outlineStyle:getComputedStyle(document.activeElement).outlineStyle,outlineWidth:getComputedStyle(document.activeElement).outlineWidth}));
  assert.notEqual(keyboardFocus.outlineStyle,"none","Keyboard focus must have a visible outline");
  assert.notEqual(keyboardFocus.outlineWidth,"0px","Keyboard focus outline must have non-zero width");
  await page.screenshot({path:path.join(evidence,"home-desktop.png"),fullPage:true});
  await page.locator('[data-workspace-target="chat"]').first().click();
  await page.locator("#view-chat").waitFor({state:"visible"});
  await page.locator("#prompt").fill("Browser QA message");
  await page.locator("#send-button").click();
  await page.getByText("Verified fixture reply",{exact:true}).waitFor({state:"visible",timeout:20000});
  assert.equal(engineRequests,1);
  await page.screenshot({path:path.join(evidence,"chat-desktop.png"),fullPage:true});
  await page.locator('[data-view="home"]').click();
  await page.locator('[data-workspace-target="library"]').click();
  await page.locator("#view-library").waitFor({state:"visible"});
  await page.locator('[data-view="home"]').click();
  await page.locator('[data-workspace-target="studio"]').click();
  await page.locator("#view-studio").waitFor({state:"visible"});
  await page.locator('[data-view="home"]').click();
  for(const width of [768,390,320,280]){
    await page.setViewportSize({width,height:844});
    assert(await page.locator("#sign-out").isVisible());
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
    assert.equal(overflow,false,"Home horizontal overflow at "+width);
    await page.screenshot({path:path.join(evidence,"home-"+width+".png"),fullPage:true});
  }
  available=false;
  await page.locator("#refresh-status").click();
  await page.locator('#workspace-avatar[data-state="offline"]').waitFor({state:"visible"});
  await page.locator('[data-view="chat"]').click();
  assert.equal(await page.locator("#send-button").isDisabled(),true);
  await page.locator("#sign-out").click();
  await page.locator("#auth-screen").waitFor({state:"visible"});
  assert.equal(await page.locator("#app-shell").evaluate(el=>el.inert),true);
  assert.deepEqual(errors,[]);
  console.log("PASS: real Chromium desktop/tablet/phone UI, auth, persistence, module navigation, fixture Send, offline gate, screenshots.");
} finally {
  await browser?.close();
  if(app)await new Promise(resolve=>app.server.close(resolve));
  await new Promise(resolve=>fixture.close(resolve));
  await rm(scratch,{recursive:true,force:true});
}
