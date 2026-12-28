import { installWorkerProcessSignalHandlers } from "../../lib/worker-process-signals.mjs";

const controller = new AbortController();
let keepAlive;
const remove = installWorkerProcessSignalHandlers({ controller });
controller.signal.addEventListener("abort", () => {
  clearInterval(keepAlive);
  process.send?.({ type: "aborted" }, () => {
    remove();
    if (process.connected) process.disconnect();
  });
}, { once: true });
keepAlive = setInterval(() => {}, 1000);
process.send?.({ type: "ready" });
