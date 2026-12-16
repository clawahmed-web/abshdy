import test from "node:test";
import assert from "node:assert/strict";
import { encryptChatTransfer,decryptChatTransfer,validPassphrase } from "../web/chat-transfer-crypto.js";
const data={format:"abshdy-chat-v1",messages:[{role:"user",text:"مرحبا"}]};
const pass="fixture-passphrase-123";
test("decrypts independent PBKDF2/AES-GCM interoperability vector",async()=>{
  assert.deepEqual(await decryptChatTransfer(Buffer.from("4142534844592d434841542d454e432d56310a000102030405060708090a0b0c0d0e0f101112131415161718191a1bfdea8cf76483b27c6ab45f91d1e32423f4f81fde452fcc380bec280cf74965ae30fbbaca30e35f6a7dade41d21c61eddcc072d2d8bba7f92356b65cc63f392cf2e6d692d61eaa46ab59328fef9d221e569b1eeacceedc6378ba15036","hex"),pass),data);
});
test("encrypted chat uses random salt and nonce and rejects tampering or bad password",async()=>{
  const a=await encryptChatTransfer(data,pass),b=await encryptChatTransfer(data,pass);
  assert.notDeepEqual(a,b);assert.deepEqual(await decryptChatTransfer(a,pass),data);
  a[a.length-1]^=1;
  await assert.rejects(decryptChatTransfer(a,pass));
  await assert.rejects(decryptChatTransfer(b,"wrong-passphrase-123"));
  assert.equal(validPassphrase("short"),false);
});
