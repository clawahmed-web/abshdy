import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import path from "node:path";

const fixturePath = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "worker-signal-child.mjs");

function waitForMessage(child, expectedType, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error(`Timed out waiting for ${expectedType}`)), timeoutMs);
    const onMessage = message => { if (message?.type === expectedType) finish(null, message); };
    const onExit = (code, signal) => finish(new Error(`Child exited before ${expectedType}: code=${code}, signal=${signal}`));
    function finish(error, value) {
      clearTimeout(timer);
      child.removeListener("message", onMessage);
      child.removeListener("exit", onExit);
      if (error) reject(error); else resolve(value);
    }
    child.on("message", onMessage);
    child.once("exit", onExit);
  });
}

async function verifyOsSignal(signalName) {
  const child = spawn(process.execPath, [fixturePath], { stdio: ["ignore", "ignore", "pipe", "ipc"], windowsHide: true });
  let stderr = "";
  child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
  const hardStop = setTimeout(() => child.kill("SIGKILL"), 7000);
  try {
    await waitForMessage(child, "ready");
    const aborted = waitForMessage(child, "aborted");
    const closed = once(child, "close");
    assert.equal(child.kill(signalName), true, "signal must be delivered to the child");
    await aborted;
    const [code, signal] = await closed;
    assert.equal(signal, null, `${signalName} should be handled, not terminate by default`);
    assert.equal(code, 0, stderr);
  } finally {
    clearTimeout(hardStop);
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }
}

for (const signalName of ["SIGINT", "SIGTERM"]) {
  test(`real child process handles ${signalName} through AbortSignal cleanup`, {
    skip: process.platform === "win32" ? "POSIX signal delivery is not equivalent on Windows" : false,
    timeout: 15000
  }, async () => verifyOsSignal(signalName));
}
