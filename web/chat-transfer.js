export const TRANSFER_FORMAT="abshdy-chat-v1";
export const MAX_TRANSFER_BYTES=1500000;
export function validateChatTransfer(data){
  if(!data || data.format!==TRANSFER_FORMAT || !Array.isArray(data.messages) || data.messages.length<1 || data.messages.length>40 ||
      Object.keys(data).some(k=>!["format","messages"].includes(k))) throw Error("Invalid chat transfer");
  const messages=data.messages.map(m=>{
    if(!m || !["user","assistant"].includes(m.role) || typeof m.text!=="string" || !m.text.trim() || m.text.length>6000 ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(m.text) || Object.keys(m).some(k=>!["role","text"].includes(k)))throw Error("Invalid message");
    return {role:m.role,text:m.text};
  });
  const result={format:TRANSFER_FORMAT,messages};
  if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_TRANSFER_BYTES)throw Error("Chat transfer too large");
  return result;
}
export function makeChatTransfer(messages){
  return validateChatTransfer({format:TRANSFER_FORMAT,messages:messages.slice(-40).map(m=>({role:m.role,text:m.content}))});
}
