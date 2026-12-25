import { createServer } from "node:https";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createPeerHandler, localAssistantAdapter } from "../lib/peer-bridge.mjs";
// Explicitly started by the laptop owner. No startup service, discovery or shell/tool execution.
const host=process.env.ABSHDY_PEER_HOST||"127.0.0.1";
const port=Number(process.env.ABSHDY_PEER_PORT||8443);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error("Invalid peer port");
if(!process.env.ABSHDY_PEER_CERT||!process.env.ABSHDY_PEER_KEY)throw Error("Provide paths to a trusted TLS certificate and key");
const key=await readFile(process.env.ABSHDY_PEER_KEY);
const cert=await readFile(process.env.ABSHDY_PEER_CERT);
const token=randomBytes(32).toString("base64url");
const expiresAt=Date.now()+15*60*1000;
const ask=localAssistantAdapter({port:Number(process.env.ABSHDY_LOCAL_ASSISTANT_PORT||1234),model:process.env.ABSHDY_LOCAL_ASSISTANT_MODEL||"local-model"});
const server=createServer({key,cert,minVersion:"TLSv1.2"},createPeerHandler({token,name:process.env.ABSHDY_PEER_NAME||"Local assistant",ask,expiresAt}));
server.requestTimeout=15000;server.headersTimeout=10000;server.maxConnections=8;
server.listen(port,host,()=>{
  console.log("Peer bridge listening on "+host+":"+port+" (HTTPS only). Token expires in 15 minutes.");
  console.log("One-time session token (keep private): "+token);
});
setTimeout(()=>{server.close();server.closeAllConnections();},15*60*1000).unref();
