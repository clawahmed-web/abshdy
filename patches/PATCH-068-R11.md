# PATCH-068-R11 — Android emulator model-seed repair

R10's Node tests, backup verification, Android unit tests, both APK builds, model download/hash checks and package/permission checks passed. Both emulator smoke variants failed before inference: the 2.66 GB candidate was downloaded and pushed to the emulator, but the test's app-private staging command failed with exit code 1.

R11 isolates that setup stage. It confirms the installed package, stages the pinned model through `run-as` relative to the app's private data directory, then independently verifies the non-empty model file and selected model filename before deleting the temporary shared-storage copy. The Arabic acceptance prompts and model quality assertions are unchanged.

This patch does not claim that the 4B model initializes, generates answers, passes Arabic quality, or works on a physical phone. Those gates remain pending the new CI run.