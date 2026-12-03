import { startServer } from "../server.mjs";
import { DEFAULT_OCR_MODEL } from "../lib/local-ocr.mjs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { evaluate } from "./benchmark-handwriting.mjs";

const execute=promisify(execFile);
const root=await mkdtemp(path.join(os.tmpdir(),"abshdy-nuqta-real-"));
let app;
async function get(raw){
  const u=new URL(raw);
  if(u.protocol!=="https:"||!["datasets-server.huggingface.co","huggingface.co","cdn-lfs.huggingface.co","cdn-lfs-us-1.huggingface.co"].includes(u.hostname))throw Error("Unexpected fixture host");
  const r=await fetch(u,{redirect:"error",signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error("Dataset HTTP "+r.status);
  return r;
}
try {
  const dataset="mahmoudsalah01/SAQR";
  const q=new URLSearchParams({dataset,config:"default",split:"test",offset:"0",length:"10"});
  const fixtures=await (await get("https://datasets-server.huggingface.co/rows?"+q)).json();
  const rows=[], payloads=new Map(), hashes=new Set();
  for(const item of fixtures.rows){
    const row=item.row;
    if(!row?.hw_image?.src||!row.text?.trim())throw Error("Invalid SAQR sample");
    const bytes=Buffer.from(await (await get(row.hw_image.src)).arrayBuffer());
    assert.ok(bytes.length&&bytes.length<=8*1024*1024);
    const hash=createHash("sha256").update(bytes).digest("hex");
    if(hashes.has(hash))continue;
    hashes.add(hash);
    const mimeType=bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a"?"image/png":bytes.subarray(0,3).toString("hex")==="ffd8ff"?"image/jpeg":null;
    assert.ok(mimeType,"Image signature");
    const filename=path.join(root,String(rows.length)+(mimeType==="image/png"?".png":".jpg"));
    await writeFile(filename,bytes,{flag:"wx",mode:0o600});
    payloads.set(filename,{mimeType,data:bytes.toString("base64")});
    rows.push({category:"arabic",split:"test",imagePath:filename,text:row.text.normalize("NFC").replace(/\s+/gu," ").trim()});
    if(rows.length===5)break;
  }
  assert.equal(rows.length,5);
  app=await startServer({dataDir:path.join(root,"data"),host:"127.0.0.1",port:0,ocrModel:DEFAULT_OCR_MODEL,ocrLocalTimeoutMs:240000});
  const url="http://127.0.0.1:"+app.address.port;
  const setup=await fetch(url+"/api/auth/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"OCR test",password:"nuqta-fixture-test-only"})});
  assert.equal(setup.status,201);
  const cookie=setup.headers.get("set-cookie").split(";")[0];
  const baseline=await evaluate(rows,async file=>(await execute("tesseract",[file,"stdout","-l","ara+eng","--psm","7"],{timeout:30000})).stdout);
  let i=0;
  const nuqta=await evaluate(rows,async file=>{
    const r=await fetch(url+"/api/ocr",{method:"POST",headers:{"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(payloads.get(file)),signal:AbortSignal.timeout(250000)});
    const body=await r.json();
    if(!r.ok||body.engine!=="nuqta"||body.requiresReview!==true){console.log("Nuqta route failed; HTTP "+r.status);throw Error("Nuqta route failed");}
    console.log("Real Nuqta sample "+(++i)+" / 5");
    return body.text;
  });
  console.log(JSON.stringify({dataset,license:"CC-BY-4.0",model:DEFAULT_OCR_MODEL,stage:"5 identical held-out Arabic lines via real local runtime",tesseract:baseline.arabic,nuqta:nuqta.arabic},null,2));
  assert.equal(nuqta.arabic.errors,0,"All 5 API calls must work with actual Nuqta, no fallback");
  assert.ok(nuqta.arabic.coverage>0,"Model must return text");
}finally{
  if(app)await new Promise(resolve=>app.server.close(resolve));
  await rm(root,{recursive:true,force:true});
}
