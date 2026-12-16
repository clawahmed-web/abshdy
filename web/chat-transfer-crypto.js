import { validateChatTransfer,MAX_TRANSFER_BYTES } from "./chat-transfer.js";
const MAGIC=new TextEncoder().encode("ABSHDY-CHAT-ENC-V1\n");
export const MAX_ENCRYPTED_BYTES=MAX_TRANSFER_BYTES+MAGIC.length+16+12+16;
const iterations=600000;
export function validPassphrase(value){return typeof value==="string" && /^[\x20-\x7e]{12,128}$/.test(value) && value.trim().length>=12;}
export function isEncryptedTransfer(bytes){return bytes.length>=MAGIC.length && MAGIC.every((v,i)=>v===bytes[i]);}
async function derive(password,salt){
  if(!validPassphrase(password))throw Error("Use a strong passphrase of 12–128 printable ASCII characters");
  const raw=new TextEncoder().encode(password);
  try {
    const base=await crypto.subtle.importKey("raw",raw,"PBKDF2",false,["deriveKey"]);
    return await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  } finally{raw.fill(0);}
}
export async function encryptChatTransfer(data,password){
  const plain=new TextEncoder().encode(JSON.stringify(validateChatTransfer(data)));
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  try {
    const key=await derive(password,salt);
    const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:MAGIC,tagLength:128},key,plain));
    const out=new Uint8Array(MAGIC.length+28+cipher.length);
    out.set(MAGIC);out.set(salt,MAGIC.length);out.set(iv,MAGIC.length+16);out.set(cipher,MAGIC.length+28);
    return out;
  }finally{plain.fill(0);}
}
export async function decryptChatTransfer(bytes,password){
  if(bytes.length>MAX_ENCRYPTED_BYTES || bytes.length<MAGIC.length+44 || !isEncryptedTransfer(bytes))throw Error("Invalid encrypted file");
  const salt=bytes.slice(MAGIC.length,MAGIC.length+16),iv=bytes.slice(MAGIC.length+16,MAGIC.length+28);
  const key=await derive(password,salt);
  let plain;
  try {
    plain=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:MAGIC,tagLength:128},key,bytes.slice(MAGIC.length+28)));
    if(plain.length>MAX_TRANSFER_BYTES)throw Error("File too large");
    return validateChatTransfer(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(plain)));
  }catch{throw Error("Incorrect passphrase or damaged file");}
  finally{plain?.fill(0);}
}
