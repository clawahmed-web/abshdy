// Translate operating-system shutdown signals into the worker runtime's
// existing AbortSignal contract. This module has no process-wide side effects
// until the installer is called by the executable entrypoint.
export function installWorkerProcessSignalHandlers({
  controller,
  processLike = process
} = {}) {
  if (!controller || typeof controller.abort !== "function" || !controller.signal) {
    throw new TypeError("An AbortController is required.");
  }
  if (!processLike || typeof processLike.on !== "function" ||
      typeof processLike.removeListener !== "function") {
    throw new TypeError("A process-like event emitter is required.");
  }

  let installed = true;
  const requestShutdown = () => {
    if (!controller.signal.aborted) controller.abort();
  };
  processLike.on("SIGINT", requestShutdown);
  processLike.on("SIGTERM", requestShutdown);

  return () => {
    if (!installed) return;
    installed = false;
    processLike.removeListener("SIGINT", requestShutdown);
    processLike.removeListener("SIGTERM", requestShutdown);
  };
}
