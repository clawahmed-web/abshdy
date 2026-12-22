// Worker credentials and one-time invite tokens must never cross a redirect.
export function workerFetch(input, options = {}) {
  return fetch(input, { ...options, redirect: "error" });
}
