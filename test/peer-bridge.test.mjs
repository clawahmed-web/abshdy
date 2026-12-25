import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createPeerHandler, localAssistantEndpoint } from "../lib/peer-bridge.mjs";
test("authenticated peer protocol uses bounded plain text and expires",async()=>{
  let now=100, calls=0;
  const token="a".repeat(43);
  const server=createServer(createPeerHandler({token,name:"Fixture assistant",expiresAt:200,now:()=>now,ask:async(text)=>{calls++;return "Reply: "+text;}}));
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  const headers={authorization:"Bearer "+token,"content-type":"application/json"};
  try {
    assert.equal((await fetch(base+"/v1/abshdy/capabilities")).status,401);
    const caps=await fetch(base+"/v1/abshdy/capabilities",{headers});
    assert.equal(caps.status,200);assert.equal((await caps.json()).protocol,"abshdy-peer-v1");
    assert.equal((await fetch(base+"/other",{headers})).status,404);
    const task=body=>fetch(base+"/v1/abshdy/task",{method:"POST",headers,body:JSON.stringify(body)});
    assert.equal((await task({text:"hello",command:"extra"})).status,400);
    assert.equal((await task({text:"x".repeat(1201)})).status,400);
    const result=await task({text:"hello"});assert.equal(result.status,200);
    assert.equal((await result.json()).reply,"Reply: hello");assert.equal(calls,1);
    now=200;assert.equal((await task({text:"again"})).status,401);assert.equal(calls,1);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
test("local assistant adapter cannot target remote addresses",()=>{
  assert.equal(localAssistantEndpoint(1234),"http://127.0.0.1:1234/v1/chat/completions");
  for(const port of [0,65536,"1234","https://example.com"])assert.throws(()=>localAssistantEndpoint(port));
});
