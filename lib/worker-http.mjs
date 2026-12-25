// Worker credentials and one-time invite tokens must never cross a redirect.
export function workerFetch(input, options = {}, fetchImpl = fetch) {
  return fetchImpl(input, { ...options, redirect: "error" });
}
