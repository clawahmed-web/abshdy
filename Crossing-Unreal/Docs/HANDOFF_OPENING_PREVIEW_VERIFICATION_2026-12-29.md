# Crossing opening preview verification handoff — 2026-12-29

Scope: `Crossing-Unreal/` only.
Base branch: `crossing-unreal`
Base SHA: `70387315b9615add0a19016f85e8e5a3ed7d13ce`
Work branch: `work/crossing-opening-preview-verification-20261229`

## Verified source
- `Tools/opening_preview.py` blob: `e7c5756170241b44ecddb4524f1a72ff29c75c8f`
- `Tools/test_opening_preview.py` blob: `cae703f12b9b6944a26bbab6c2e285dfef5db5c3`
- `Docs/OPENING_DEMO.md` blob: `20ed4f0370ee6d8e10b45e54dc1532301911f9e1`

## Execution
The exact fetched source and test module contents were reconstructed in an isolated Python workspace and the existing test module was executed with Python 3.13:
- `test_plan`: passed
- `test_success_receipt`: passed
- `test_failure_stops`: passed
- Result: 3 passed, 0 failed, exit code 0

This verifies the preview orchestration plan and receipt/fail-fast behavior only. It does not run Unreal, PowerShell, Blender, Node source checks, map generation, PIE, visual QA, or packaging.

## Current opening-demo boundary
`Docs/OPENING_DEMO.md` explicitly describes a source prototype. It does not establish a saved `.umap`, final rigged human assets, an Unreal build, or a playable acceptance result. The local execution environment has Python, Node and g++, but no `UnrealEditor`, `UnrealEditor-Cmd`, or PowerShell executable.

## Resume
1. On the intended Windows workstation, inspect UE5.9, project plugins, Blender availability, and existing staging before invoking the preview plan.
2. Run the non-destructive dry-run first.
3. Run the full preview orchestration only after prerequisites and output/staging safety are confirmed.
4. Inspect the generated receipt and logs; require manual visual and physical-input review before claiming Opening Demo acceptance.
5. Preserve all owner-authored story content and deferred dimensions.
