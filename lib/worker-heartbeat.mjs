// Keep the scheduler heartbeat alive across transient server/network failures.
// A failed attempt is retried sooner; successful attempts return to the normal cadence.
export function startWorkerHeartbeat({
  send,
  intervalMs = 20_000,
  retryMs = 5_000,
  onError = () => {},
  setTimer = setTimeout,
  clearTimer = clearTimeout
} = {}) {
  if (typeof send !== "function") throw new TypeError("A heartbeat send function is required.");
  if (!Number.isFinite(intervalMs) || intervalMs < 1) throw new RangeError("Heartbeat interval must be positive.");
  if (!Number.isFinite(retryMs) || retryMs < 1) throw new RangeError("Heartbeat retry delay must be positive.");

  let stopped = false;
  let inFlight = false;
  let timer = null;

  const schedule = delay => {
    if (stopped) return;
    timer = setTimer(() => {
      timer = null;
      void tick();
    }, delay);
    timer?.unref?.();
  };

  const tick = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    let succeeded = false;
    try {
      await send();
      succeeded = true;
    } catch (error) {
      try {
        onError(error);
      } catch {
        // A logging callback must not stop future heartbeat attempts.
      }
    } finally {
      inFlight = false;
      schedule(succeeded ? intervalMs : retryMs);
    }
  };

  void tick();
  return () => {
    stopped = true;
    if (timer !== null) clearTimer(timer);
    timer = null;
  };
}
