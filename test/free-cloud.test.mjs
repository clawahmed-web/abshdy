import { test } from "node:test";
import assert from "node:assert/strict";
import { FREE_MODEL, openFreeCloud, cloudUsage, validateCloudRequest } from "../lib/free-cloud.mjs";
const key="test-not-a-real-key";
const now=1000000000;
const runtime=()=>({store:{},save:async()=>{}});
test("cloud sends only latest text with zero-price routing, no prior messages",async()=>{
  const r=runtime();
  let observed;
  const res=await openFreeCloud(r,[{role:"system",content:"private library"},{role:"user",content:"private earlier chat"},{role:"assistant",content:"earlier answer"},{role:"user",content:"Hello"}],{key,now,fetchImpl:async(url,opts)=>{
    observed={url,opts}; return Response.json({choices:[{message:{content:"Hi"}}]});
  }});
  assert.equal(res.status,200);
  assert.equal(observed.url,"https://openrouter.ai/api/v1/chat/completions");
  assert.equal(observed.opts.redirect,"error");
  const body=JSON.parse(observed.opts.body);
  assert.equal(body.model,FREE_MODEL);
  assert.deepEqual(body.provider.max_price,{prompt:0,completion:0,request:0});
  assert.equal(body.messages.length,2);
  assert.equal(body.messages.at(-1).content,"Hello");
  assert.ok(!observed.opts.body.includes("private"));
  assert.equal(cloudUsage(r,now).remaining,49);
});
test("quota counts failed attempts, blocks minute and rolling daily limits, no paid fallback",async()=>{
  const r=runtime();
  let calls=0;
  const opts={key,now,fetchImpl:async()=>{calls++;return new Response("",{status:429})}};
  const msg=[{role:"user",content:"Hello"}];
  await assert.rejects(openFreeCloud(r,msg,opts),e=>e.status===429);
  assert.equal(cloudUsage(r,now).used,1);
  r.store.freeCloudAttempts=Array(20).fill(now-1);
  await assert.rejects(openFreeCloud(r,msg,opts),e=>e.status===429);
  r.store.freeCloudAttempts=Array(50).fill(now-61000);
  await assert.rejects(openFreeCloud(r,msg,opts),e=>e.status===429);
  assert.equal(calls,1);
  assert.equal(cloudUsage(r,now+86400000).remaining,50);
});
test("cloud requires configuration and explicit consent; rejects images",()=>{
  const before=process.env.ABSHDY_FREE_CLOUD, priorKey=process.env.OPENROUTER_API_KEY;
  try {
    delete process.env.ABSHDY_FREE_CLOUD;
    assert.throws(()=>validateCloudRequest({content:"x",cloudConsent:true},FREE_MODEL),e=>e.status===503);
    process.env.ABSHDY_FREE_CLOUD="1";process.env.OPENROUTER_API_KEY=key;
    assert.throws(()=>validateCloudRequest({content:"x"},FREE_MODEL),e=>e.status===403);
    assert.throws(()=>validateCloudRequest({content:"x",image:{},cloudConsent:true},FREE_MODEL),e=>e.status===400);
    assert.doesNotThrow(()=>validateCloudRequest({content:"x",cloudConsent:true},FREE_MODEL));
  }finally{if(before===undefined)delete process.env.ABSHDY_FREE_CLOUD;else process.env.ABSHDY_FREE_CLOUD=before;if(priorKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=priorKey;}
});
