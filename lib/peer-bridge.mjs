import { timingSafeEqual } from "node:crypto";
export const PROTOCOL="abshdy-peer-v1";
export const TOKEN_PATTERN=/^[A-Za-z0-9_-]{43}$/;
const safeText=(s,max)=>typeof s==="string" && s.trim().length>0 && s.trim().length<=max && !/[\x00-\x08\x0b-\x1f\x7f\p{Cf}]/u.test(s) ? s.trim() : null;
export function createPeerHandler({token,name,ask,expiresAt,now=Date.now}){
  if(!TOKEN_PATTERN.test(token)||!safeText(name,80)||typeof ask!=="function"||!Number.isFinite(expiresAt))throw Error("Invalid peer configuration");
  let busy=false;
  const send=(res,status,data)=>{
    if(res.destroyed || res.writableEnded)return;
    res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","connection":"close"});
    res.end(JSON.stringify(data));
  };
  return async(req,res)=>{
    const auth=req.headers.authorization||"";
    const expected="Bearer "+token;
    if(now()>=expiresAt || Buffer.byteLength(auth)!==Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(auth),Buffer.from(expected))){
      send(res,401,{error:"Unauthorized or expired"});return;
    }
    if(req.method==="GET"&&req.url==="/v1/abshdy/capabilities"){
      send(res,200,{protocol:PROTOCOL,name,textTask:true});return;
    }
    if(req.method!=="POST"||req.url!=="/v1/abshdy/task"){
      send(res,404,{error:"Unsupported route"});return;
    }
    if(busy){send(res,429,{error:"Busy"});return;}
    if(!/^application\/json(?:;|$)/i.test(req.headers["content-type"]||"")){send(res,415,{error:"JSON required"});return;}
    busy=true;
    const abort=new AbortController();
    const timeout=setTimeout(()=>abort.abort(),25000);
    res.on("close",()=>abort.abort());
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){
        size+=chunk.length;
        if(size>8192){send(res,413,{error:"Too large"});return;}
        chunks.push(chunk);
      }
      let body;
      try { body=JSON.parse(Buffer.concat(chunks).toString("utf8")); }
      catch { send(res,400,{error:"Invalid JSON"});return; }
      if(now()>=expiresAt || abort.signal.aborted){send(res,401,{error:"Session unavailable"});return;}
      const text=safeText(body?.text,1200);
      if(!text||Object.keys(body).length!==1){send(res,400,{error:"One text task required"});return;}
      const result=await ask(text,abort.signal);
      const reply=safeText(result,3000);
      if(!reply||abort.signal.aborted||now()>=expiresAt){send(res,502,{error:"Unavailable"});return;}
      send(res,200,{protocol:PROTOCOL,reply});
    }catch{send(res,502,{error:"Task unavailable"});}
    finally{clearTimeout(timeout);busy=false;}
  };
}
// Only a laptop-local compatible assistant endpoint; never arbitrary upstream URLs.
export function localAssistantEndpoint(port){
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error("Invalid local assistant port");
  return "http://127.0.0.1:"+port+"/v1/chat/completions";
}
export function localAssistantAdapter({port,model}){
  const endpoint=localAssistantEndpoint(port);
  if(!safeText(model,120))throw Error("Invalid model");
  return async(text,signal)=>{
    const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json"},redirect:"error",signal,
      body:JSON.stringify({model,messages:[{role:"user",content:text}],stream:false,max_tokens:512})});
    if(!response.ok||!response.body)throw Error("Local assistant unavailable");
    const reader=response.body.getReader();let total=0;const chunks=[];
    try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>96*1024)throw Error("Response too large");chunks.push(Buffer.from(value));}}
    finally{await reader.cancel().catch(()=>{});}
    return JSON.parse(Buffer.concat(chunks).toString("utf8"))?.choices?.[0]?.message?.content;
  };
}
