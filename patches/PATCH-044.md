# Original PATCH-044 — local known-image vision benchmark

## Completed

- Added scripts/benchmark-vision.mjs with three generated, in-memory RGB PNG fixtures: a centered yellow square, a centered blue circle with an Arabic question, and three red bars.
- The benchmark sends fixtures only to a validated loopback Ollama endpoint, rejects redirects and external hosts, and reports per-fixture correctness plus aggregate accuracy, coverage, failed requests, and mean latency.
- Reports include fixture IDs and scores only. They omit prompts, raw model answers, image bytes, and local file paths.

## Verification

- Targeted vision-benchmark tests: 4/4 passed. Tests verify PNG chunk CRCs and decoded pixels, English/Arabic answer scoring, Ollama request shape, aggregate reporting, and external-endpoint rejection.
- Full Node suite: 121/121 passed. The npm command is unavailable here, so Node ran all test/*.test.mjs files directly.
- JavaScript syntax and whitespace checks passed.
- The Ollama protocol test used a local mock that returned expected phrases. It did not run a vision model or measure real comprehension.

## Remaining work

- Install or configure a free local vision model on the target computer, then run: node scripts/benchmark-vision.mjs MODEL_NAME
- Record real image-comprehension accuracy and latency before marking this patch complete. Keep images and inference local.
- Original PATCH-045 is next.
