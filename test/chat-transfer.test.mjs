import test from "node:test";
import assert from "node:assert/strict";
import { validateChatTransfer,makeChatTransfer } from "../web/chat-transfer.js";
test("portable chat is text only and preserves Arabic and roles",()=>{
  const data=makeChatTransfer([{role:"user",content:"مرحبا",attachment:{name:"private.png"}},{role:"assistant",content:"أهلا"}]);
  assert.deepEqual(data,{format:"abshdy-chat-v1",messages:[{role:"user",text:"مرحبا"},{role:"assistant",text:"أهلا"}]});
  assert.deepEqual(validateChatTransfer(JSON.parse(JSON.stringify(data))),data);
});
test("portable chat rejects extra fields and invalid roles or size",()=>{
  const valid={format:"abshdy-chat-v1",messages:[{role:"user",text:"x"}]};
  for(const data of [{...valid,token:"private"},{...valid,messages:[]},{...valid,messages:[{role:"system",text:"x"}]},{...valid,messages:[{role:"user",text:"x",command:"y"}]},{...valid,messages:[{role:"user",text:"x".repeat(6001)}]},{...valid,messages:Array(41).fill(valid.messages[0])}])assert.throws(()=>validateChatTransfer(data));
});
