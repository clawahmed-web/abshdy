import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { installWorkerProcessSignalHandlers } from "../lib/worker-process-signals.mjs";

test("SIGINT aborts the worker runtime and removes both signal listeners on cleanup", () => {
  const processLike = new EventEmitter();
  const controller = new AbortController();
  const removeHandlers = installWorkerProcessSignalHandlers({ controller, processLike });

  assert.equal(processLike.listenerCount("SIGINT"), 1);
  assert.equal(processLike.listenerCount("SIGTERM"), 1);
  processLike.emit("SIGINT");
  assert.equal(controller.signal.aborted, true);

  removeHandlers();
  removeHandlers();
  assert.equal(processLike.listenerCount("SIGINT"), 0);
  assert.equal(processLike.listenerCount("SIGTERM"), 0);
});

test("SIGTERM aborts the worker runtime exactly once", () => {
  const processLike = new EventEmitter();
  const controller = new AbortController();
  let abortEvents = 0;
  controller.signal.addEventListener("abort", () => { abortEvents += 1; });
  const removeHandlers = installWorkerProcessSignalHandlers({ controller, processLike });

  processLike.emit("SIGTERM");
  processLike.emit("SIGINT");
  assert.equal(controller.signal.aborted, true);
  assert.equal(abortEvents, 1);
  removeHandlers();
});

test("signal handler installation rejects invalid dependencies", () => {
  assert.throws(() => installWorkerProcessSignalHandlers({}), /AbortController/);
  assert.throws(() => installWorkerProcessSignalHandlers({
    controller: new AbortController(),
    processLike: {}
  }), /process-like/);
});
