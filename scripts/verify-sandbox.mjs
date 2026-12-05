import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { runSandbox } from "../server.mjs";

const IMAGES = ["node:20-alpine", "python:3.12-alpine"];

function requireDockerAndImages() {
  const info = spawnSync("docker", ["info"], { encoding: "utf8", timeout: 5000, windowsHide: true });
  if (info.error?.code === "ENOENT") throw new Error("Docker is not installed. This check never downloads Docker or images.");
  if (info.error || info.status !== 0) throw new Error("Docker is installed but its local daemon is not available.");
  for (const image of IMAGES) {
    const result = spawnSync("docker", ["image", "inspect", image], { encoding: "utf8", timeout: 5000, windowsHide: true });
    if (result.error || result.status !== 0) throw new Error("Preload the local image before this offline check: " + image);
  }
}

function containerName() { return "abshdy-" + randomUUID(); }

function runProbe(language, source, name) {
  const result = runSandbox(language, source, { containerName: name });
  assert.equal(result.exitCode, 0, language + " isolation probe failed: " + result.stderr);
  assert.equal(result.timedOut, false);
  return JSON.parse(result.stdout.trim());
}

function expectMemoryLimit(language, source) {
  const result = runSandbox(language, source, { containerName: containerName() });
  assert.notEqual(result.exitCode, 0, language + " exceeded the configured memory limit without failing");
  assert.doesNotMatch(result.stdout, /allocation completed/);
}

function expectTimeoutCleanup(language, source) {
  const name = containerName();
  let error;
  try { runSandbox(language, source, { containerName: name }); }
  catch (caught) { error = caught; }
  assert.ok(error, language + " infinite-loop probe unexpectedly returned");
  assert.match(error.message, /timed out/i);
  assert.equal(error.containerName, name);
  const inspect = spawnSync("docker", ["inspect", name], { encoding: "utf8", timeout: 5000, windowsHide: true });
  assert.notEqual(inspect.status, 0, language + " timed-out container was left behind");
}

requireDockerAndImages();
const tempRoot = await mkdtemp(path.join(os.tmpdir(), "abshdy-sandbox-check-"));
const marker = "ABSHDY_HOST_FILE_MUST_NOT_BE_READ_" + randomUUID();
const readPath = path.join(tempRoot, "host-sentinel.txt");
const writePath = path.join(tempRoot, "host-write-probe.txt");
await writeFile(readPath, marker, { flag: "wx" });

try {
  const jsSource = `(async()=>{const fs=require('node:fs');const net=require('node:net');const readPath=${JSON.stringify(readPath)};const writePath=${JSON.stringify(writePath)};const rootPath='/abshdy-write-${randomUUID()}';let hostReadable=false,hostWriteBlocked=false,rootWriteBlocked=false;try{hostReadable=fs.readFileSync(readPath,'utf8')===${JSON.stringify(marker)}}catch{}try{fs.writeFileSync(writePath,'host-write')}catch{hostWriteBlocked=true}try{fs.writeFileSync(rootPath,'root-write')}catch{rootWriteBlocked=true}const networkBlocked=await new Promise(resolve=>{const socket=net.createConnection({host:'1.1.1.1',port:443});const timer=setTimeout(()=>{socket.destroy();resolve(true)},1500);socket.once('connect',()=>{clearTimeout(timer);socket.destroy();resolve(false)});socket.once('error',()=>{clearTimeout(timer);resolve(true)})});console.log(JSON.stringify({hostReadable,hostWriteBlocked,rootWriteBlocked,networkBlocked}))})().catch(error=>{console.error(error.message);process.exitCode=1})`;
  const jsResult = runProbe("javascript", jsSource, containerName());
  for (const key of ["hostWriteBlocked", "rootWriteBlocked", "networkBlocked"]) assert.equal(jsResult[key], true, "JavaScript: " + key);
  assert.equal(jsResult.hostReadable, false, "JavaScript read a host sentinel file");

  const pySource = [
    "import json, os, socket",
    `read_path = ${JSON.stringify(readPath)}`,
    `write_path = ${JSON.stringify(writePath)}`,
    `marker = ${JSON.stringify(marker)}`,
    `root_path = ${JSON.stringify("/abshdy-write-" + randomUUID())}`,
    "try: host_readable = open(read_path, encoding='utf-8').read() == marker",
    "except OSError: host_readable = False",
    "try: open(write_path, 'w', encoding='utf-8').write('host-write'); host_write_blocked = False",
    "except OSError: host_write_blocked = True",
    "try: open(root_path, 'w', encoding='utf-8').write('root-write'); root_write_blocked = False",
    "except OSError: root_write_blocked = True",
    "try: socket.create_connection(('1.1.1.1', 443), timeout=1.5); network_blocked = False",
    "except OSError: network_blocked = True",
    "print(json.dumps(dict(hostReadable=host_readable, hostWriteBlocked=host_write_blocked, rootWriteBlocked=root_write_blocked, networkBlocked=network_blocked)))"
  ].join("\n");
  const pyResult = runProbe("python", pySource, containerName());
  for (const key of ["hostWriteBlocked", "rootWriteBlocked", "networkBlocked"]) assert.equal(pyResult[key], true, "Python: " + key);
  assert.equal(pyResult.hostReadable, false, "Python read a host sentinel file");

  expectMemoryLimit("javascript", "const chunks=[];while(true)chunks.push(Buffer.alloc(16*1024*1024));console.log('allocation completed')");
  expectMemoryLimit("python", "chunks=[]\nwhile True: chunks.append(bytearray(16*1024*1024))\nprint('allocation completed')");
  expectTimeoutCleanup("javascript", "while(true){}");
  expectTimeoutCleanup("python", "while True: pass");
  console.log("Sandbox isolation probes passed for JavaScript and Python; no images were downloaded.");
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
