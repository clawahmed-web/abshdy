// Local-only OCR transport. No external inference service, keys or automatic downloads.
export const DEFAULT_OCR_MODEL = "hf.co/SalahALHaismawi/Nuqta-Arabic-OCR-0.8B-GGUF:Q4_K_M";
export const HIGH_OCR_MODEL = "hf.co/SalahALHaismawi/Nuqta-Arabic-OCR-4B-GGUF:Q4_K_M";
const LIMIT = 256 * 1024;
const MAX_TEXT = 16000;
let busy = false;
const failure = (message, status, unavailable = false) => Object.assign(new Error(message), {status, unavailable});
export async function recognizeLocalOcr(bytes, options = {}) {
  if (busy) throw failure("OCR engine is busy. Try again shortly.", 429);
  const base = new URL(options.ocrLocalUrl || "http://127.0.0.1:11434");
  if (base.protocol !== "http:" || base.hostname !== "127.0.0.1" || base.username || base.password ||
      base.pathname !== "/" || base.search || base.hash) throw failure("OCR requires a loopback-only Ollama endpoint.", 503);
  const model = options.ocrModel || process.env.ABSHDY_OCR_MODEL || DEFAULT_OCR_MODEL;
  if (![DEFAULT_OCR_MODEL, HIGH_OCR_MODEL].includes(model)) throw failure("Unsupported local OCR model.", 503);
  busy = true;
  try {
    let response;
    try {
      response = await fetch(new URL("/api/chat", base), {
        method:"POST", redirect:"error", signal:AbortSignal.timeout(options.ocrLocalTimeoutMs || 180000),
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model, stream:false, think:false,
          messages:[{role:"user",content:"Transcribe the visible text verbatim in reading order, preserving Arabic diacritics, English, numbers and line breaks. Do not interpret, translate, correct or complete text. Mark illegible spans [غير واضح / illegible]. Return transcription only. For prescriptions never infer a medicine or dose.",images:[bytes.toString("base64")]}],
          options:{temperature:0,num_predict:4096}, keep_alive:"5m"
        })
      });
    } catch(error) {
      if (error.name === "TimeoutError" || error.name === "AbortError") throw failure("Local OCR timed out.",504);
      throw failure("Local OCR runtime is unavailable.",503,true);
    }
    if (response.status === 404) { await response.body?.cancel(); throw failure("Local OCR model is not installed.",503,true); }
    if (!response.ok) { await response.body?.cancel(); throw failure("Local OCR engine could not process the image.",502); }
    const reader = response.body.getReader();
    const chunks = [];
    let count = 0;
    try {
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        count += value.byteLength;
        if (count > LIMIT) { await reader.cancel(); throw failure("Local OCR response exceeded the safe limit.",413); }
        chunks.push(Buffer.from(value));
      }
    } finally { reader.releaseLock(); }
    let result;
    try { result=JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw failure("Invalid local OCR response.",502); }
    const text = result?.message?.content;
    if (typeof text !== "string" || !text.trim()) throw failure("No readable text returned by local OCR.",422);
    if (result.done_reason === "length" || text.length > MAX_TEXT) throw failure("OCR output incomplete; try a smaller image.",413);
    return {text:text.trim(),languages:"ara+eng",engine:"nuqta",model,requiresReview:true};
  } finally { busy = false; }
}
