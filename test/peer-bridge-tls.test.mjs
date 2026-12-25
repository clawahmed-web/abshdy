import test from "node:test";
import assert from "node:assert/strict";
import { createServer as httpsServer, request } from "node:https";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createPeerHandler, localAssistantAdapter } from "../lib/peer-bridge.mjs";

test("TLS bridge to loopback assistant: consent token, bounded text and expiry", async()=>{
  const dir=await mkdtemp(join(tmpdir(),"abshdy-tls-"));
  let peer, upstream;
  try {
    const certPath=join(dir,"cert.pem"), keyPath=join(dir,"key.pem");
    execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-addext","subjectAltName=IP:127.0.0.1","-keyout",keyPath,"-out",certPath],{stdio:"ignore"});
    const cert=await readFile(certPath),key=await readFile(keyPath);
    let calls=0,now=1;
    upstream=createServer(async(req,res)=>{
      assert.equal(req.url,"/v1/chat/completions");
      const chunks=[];for await(const chunk of req)chunks.push(chunk);
      const body=JSON.parse(Buffer.concat(chunks));
      assert.deepEqual(body.messages,[{role:"user",content:"hello"}]);
      assert.equal(body.stream,false);assert.equal(body.tools,undefined);
      calls++;
      res.writeHead(200,{"content-type":"application/json"});
      res.end(JSON.stringify({choices:[{message:{content:"Fixture reply"}}]}));
    });
    await new Promise(resolve=>upstream.listen(0,"127.0.0.1",resolve));
    const token="a".repeat(43);
    peer=httpsServer({key,cert,minVersion:"TLSv1.2"},createPeerHandler({token,name:"TLS fixture",expiresAt:10,now:()=>now,ask:localAssistantAdapter({port:upstream.address().port,model:"fixture"})}));
    await new Promise(resolve=>peer.listen(0,"127.0.0.1",resolve));
    const call=(path,body,auth=token,ca=cert)=>new Promise((resolve,reject)=>{
      const req=request({host:"127.0.0.1",port:peer.address().port,path,ca,method:body===undefined?"GET":"POST",headers:{authorization:"Bearer "+auth,"content-type":"application/json"}},res=>{
        const chunks=[];res.on("data",x=>chunks.push(x));res.on("end",()=>resolve({status:res.statusCode,body:JSON.parse(Buffer.concat(chunks))}));
      });req.on("error",reject);req.end(body);
    });
    await assert.rejects(call("/v1/abshdy/capabilities",undefined,token,[]));
    assert.equal((await call("/v1/abshdy/capabilities",undefined,"bad")).status,401);
    assert.equal((await call("/v1/abshdy/capabilities")).body.textTask,true);
    assert.equal((await call("/v1/abshdy/task","{")).status,400);
    assert.equal((await call("/v1/abshdy/task",JSON.stringify({text:"hello",tools:[]}))).status,400);
    assert.equal((await call("/v1/abshdy/task",JSON.stringify({text:"x".repeat(9000)}))).status,413);
    assert.equal((await call("/v1/abshdy/task",JSON.stringify({text:"hello"}))).body.reply,"Fixture reply");
    assert.equal(calls,1);
    now=10;
    assert.equal((await call("/v1/abshdy/task",JSON.stringify({text:"hello"}))).status,401);
    assert.equal(calls,1);
  } finally {
    if(peer){peer.closeAllConnections();await new Promise(resolve=>peer.close(resolve));}
    if(upstream){upstream.closeAllConnections();await new Promise(resolve=>upstream.close(resolve));}
    await rm(dir,{recursive:true,force:true});
  }
});
