import {readFile,writeFile} from "node:fs/promises";
import {performance} from "node:perf_hooks";
import {localOllamaBase} from "../lib/local-ollama-url.mjs";
import {assess} from "../lib/chat-quality.mjs";
const fixtures=JSON.parse(await readFile(new URL("../test/fixtures/chat-quality-100.json",import.meta.url),"utf8"));
const models=process.argv.slice(2);
if(!models.length)throw Error("Usage: node scripts/benchmark-chat.mjs <installed-model> [installed-model...]");
const base=localOllamaBase();
const installed=await fetch(base+"/api/tags",{redirect:"error",signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error("Cannot list local models");return r.json()});
for(const m of models)if(!installed.models.some(x=>x.name===m))throw Error("Not installed locally: "+m);
const rows=[];
for(const model of models)for(const f of fixtures){
 const start=performance.now();let first=null,answer="",error=null,done=false;
 try{
  const r=await fetch(base+"/api/chat",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},body:JSON.stringify({model,stream:true,think:false,messages:[{role:"system",content:"Answer in the user's language. Be concise unless detail is requested. Avoid repeating phrases. Do not invent facts."},{role:"user",content:f.prompt}],options:{temperature:0.5,num_predict:256,repeat_penalty:1.2,top_k:40,top_p:0.9}}),signal:AbortSignal.timeout(120000)});
  if(!r.ok||!r.body)throw Error("HTTP "+r.status);
  const reader=r.body.getReader(),decoder=new TextDecoder();let pending="";
  const consume=line=>{if(!line.trim())return;const j=JSON.parse(line);if(j.error)throw Error(j.error);const chunk=j.message?.content||"";if(chunk){if(first===null)first=performance.now()-start;answer+=chunk;}if(j.done)done=true;};
  try{while(true){const {value,done:end}=await reader.read();if(end)break;pending+=decoder.decode(value,{stream:true});let idx;while((idx=pending.indexOf("\n"))>=0){consume(pending.slice(0,idx));pending=pending.slice(idx+1);}if(pending.length>1000000||answer.length>100000)throw Error("Response too large");}consume(pending+decoder.decode());}finally{await reader.cancel().catch(()=>{});}
  if(!done)throw Error("Incomplete response");
 }catch(e){error=String(e.message).slice(0,200);}
 rows.push({model,id:f.id,lang:f.lang,category:f.category,firstMs:first,totalMs:performance.now()-start,error,answer,...assess(f,answer)});
 console.log(model,f.id,error||"recorded");
}
const output={runtime:"local Ollama (not Android LiteRT)",recordedAt:new Date().toISOString(),rows};await writeFile("chat-quality-results.json",JSON.stringify(output,null,2)+"\n");console.log("Saved chat-quality-results.json; human review required.");
