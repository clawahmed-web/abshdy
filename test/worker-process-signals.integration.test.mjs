import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const signalModule = pathToFileURL(path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../lib/worker-process-signals.mjs"
)).href;

async function verifyOsSignal(signalName) {
  const source = `
    import { installWorkerProcessSignalHandlers } from ${JSON.stringify(signalModule)};
    const controller = new AbortController();
    const remove = installWorkerProcessSignalHandlers({ controller });
    controller.signal.addEventListener("abort", () => {
      process.stdout.write("ABORTED\\n");
      remove();
      clearInterval(keepAlive);
      setTimeout(() => process.exit(0), 0);
    }, { once: true });
    const keepAlive = setInterval(() => {}, 1000);
    process.stdout.write("READY\\n");
  `;
  const child = spawn(process.execPath, ["--input-type=module", "-e", source], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true
  });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
  child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });

  const deadline = setTimeout(() => child.kill("SIGKILL"), 5000);
  try {
    while (!stdout.includes("READY\\n") && child.exitCode === null) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.match(stdout, /READY\\n/, "child must install handlers before signal delivery");
    assert.equal(child.kill(signalName), true, "signal must be delivered to the child");
    const [code, signal] = await once(child, "close");
    assert.equal(signal, null, `${signalName} should be handled, not terminate by default`);
    assert.equal(code, 0, stderr);
    assert.match(stdout, /ABORTED\\n/, "runtime AbortSignal must be aborted");
  } finally {
    clearTimeout(deadline);
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }
}

for (const signalName of ["SIGINT", "SIGTERM"]) {
  test(`real child process handles ${signalName} through AbortSignal cleanup`, {
    skip: process.platform === "win32" ? "POSIX signal delivery is not equivalent on Windows" : false,
    timeout: 8000
  }, async () => verifyOsSignal(signalName));
}
