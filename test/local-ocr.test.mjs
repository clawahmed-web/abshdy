import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { startServer } from "../server.mjs";
import { recognizeLocalOcr, DEFAULT_OCR_MODEL, HIGH_OCR_MODEL } from "../lib/local-ocr.mjs";

const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX2sAAAAASUVORK5CYII=", "base64");
async function fixture(handler) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  return {server,url:"http://127.0.0.1:"+server.address().port};
}
const close = server => new Promise(resolve => server.close(resolve));
test("authenticated OCR endpoint uses local Nuqta and returns literal text with engine attribution", async () => {
  let received;
  const mock = await fixture(async (req,res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    received = {path:req.url,body:JSON.parse(Buffer.concat(chunks).toString())};
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({message:{content:"كِتابٌ\nBook 123"},done:true,done_reason:"stop"}));
  });
  const root = await mkdtemp(path.join(os.tmpdir(),"abshdy-localocr-"));
  let app;
  try {
    app = await startServer({dataDir:root,host:"127.0.0.1",port:0,ocrLocalUrl:mock.url,ocrModel:HIGH_OCR_MODEL});
    const url = "http://127.0.0.1:"+app.address.port;
    const payload = {mimeType:"image/png",data:image.toString("base64")};
    const request = cookie => fetch(url+"/api/ocr",{method:"POST",headers:{"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(payload)});
    assert.equal((await request()).status,401);
    assert.equal(received,undefined);
    const setup = await fetch(url+"/api/auth/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"OCR test",password:"local-ocr-test-only"})});
    assert.equal(setup.status,201);
    const cookie = setup.headers.get("set-cookie").split(";")[0];
    const res = await request(cookie);
    assert.equal(res.status,200);
    assert.equal(res.headers.get("cache-control"),"no-store");
    assert.deepEqual(await res.json(),{text:"كِتابٌ\nBook 123",languages:"ara+eng",engine:"nuqta",model:HIGH_OCR_MODEL,requiresReview:true});
    assert.equal(received.path,"/api/chat");
    assert.equal(received.body.model,HIGH_OCR_MODEL);
    assert.deepEqual(received.body.messages[0].images,[payload.data]);
    assert.equal(received.body.stream,false);
    assert.equal(received.body.think,false);
  } finally { if(app) await close(app.server); await close(mock.server); await rm(root,{recursive:true,force:true}); }
});
test("local OCR rejects non-loopback endpoints and nonapproved models",async()=>{
  await assert.rejects(recognizeLocalOcr(image,{ocrLocalUrl:"https://example.com"}),/loopback/);
  await assert.rejects(recognizeLocalOcr(image,{ocrModel:"external-model"}),/Unsupported/);
});
test("missing model is distinguished from empty or truncated OCR",async()=>{
  let mode=404;
  const mock=await fixture((req,res)=>{
    req.resume();
    res.statusCode=mode===404?404:200;
    res.end(JSON.stringify({message:{content:mode===1?"text":""},done_reason:mode===1?"length":"stop"}));
  });
  try {
    const opts={ocrLocalUrl:mock.url,ocrModel:DEFAULT_OCR_MODEL};
    await assert.rejects(recognizeLocalOcr(image,opts),e=>e.status===503&&e.unavailable===true);
    mode=0;
    await assert.rejects(recognizeLocalOcr(image,opts),e=>e.status===422&&!e.unavailable);
    mode=1;
    await assert.rejects(recognizeLocalOcr(image,opts),e=>e.status===413);
  }finally{await close(mock.server)}
});
