export const FREE_MODEL = "openrouter/free";
export const FREE_DAILY_LIMIT = 50;
export const FREE_MINUTE_LIMIT = 20;
const URL = "https://openrouter.ai/api/v1/chat/completions";
const error = (message,status) => Object.assign(new Error(message),{status});
const day = 86400000;
const minute = 60000;

export function freeCloudEnabled() {
  return process.env.ABSHDY_FREE_CLOUD === "1" && Boolean(process.env.OPENROUTER_API_KEY?.trim());
}
export function cloudUsage(runtime, now=Date.now()) {
  const timestamps = (Array.isArray(runtime.store.freeCloudAttempts) ? runtime.store.freeCloudAttempts : []).filter(t=>Number.isFinite(t)&&t>now-day&&t<=now);
  return {timestamps, used:timestamps.length, remaining:Math.max(0,FREE_DAILY_LIMIT-timestamps.length), minuteUsed:timestamps.filter(t=>t>now-minute).length};
}
export function validateCloudRequest(body, model) {
  if(model!==FREE_MODEL)return;
  if(!freeCloudEnabled())throw error("Free cloud is disabled or missing its server key.",503);
  if(body.cloudConsent!==true)throw error("Explicit consent is required to send this message to OpenRouter.",403);
  if(body.image || !String(body.content||"").trim())throw error("Free cloud currently accepts text only. Images stay local.",400);
}
export async function openFreeCloud(runtime, actualMessages, {stream=false, signal, fetchImpl=fetch, now=Date.now(), key=process.env.OPENROUTER_API_KEY}={}) {
  if(!key?.trim())throw error("Free cloud key is not configured.",503);
  const latest=actualMessages.at(-1);
  if(latest?.role!=="user"||typeof latest.content!=="string"||latest.images?.length)throw error("Free cloud accepts a single text message.",400);
  const usage=cloudUsage(runtime,now);
  if(usage.remaining===0||usage.minuteUsed>=FREE_MINUTE_LIMIT)throw error("Free cloud quota reached; no paid fallback.",429);
  // Reserve before any network call; even failed attempts count. Single server process.
  runtime.store.freeCloudAttempts=[...usage.timestamps,now];
  await runtime.save();
  let response;
  try {
    response=await fetchImpl(URL,{method:"POST",redirect:"error",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},
      signal:signal?AbortSignal.any([signal,AbortSignal.timeout(120000)]):AbortSignal.timeout(120000),
      body:JSON.stringify({model:FREE_MODEL,messages:[
        {role:"system",content:"Answer the user's latest question in their language. Do not assume access to their previous conversations or private files."},
        {role:"user",content:latest.content.slice(0,20000)}
      ],stream,max_tokens:4096,provider:{max_price:{prompt:0,completion:0,request:0}}})});
  } catch {throw error("Free cloud unavailable. No paid fallback.",503);}
  if(!response.ok){
    await response.body?.cancel();
    throw error("Free cloud returned HTTP "+response.status+"; no paid fallback.",response.status===429?429:503);
  }
  return response;
}
