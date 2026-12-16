# PhotoForge 3D — continuation handoff

Single canonical location: clawahmed-web/abshdy, branch photoforge-3d, folder PhotoForge3D. Do not create a second repo, use main, restart from the overlay, or modify other projects.

## Last full local release: V0.17
- Source: PhotoForge3D_v0.17_Source.zip, conversation attachment ID file_0000000075748210a4aa0dce3e38ec31, SHA256 3f2f5b11ac38c335d02efe98863a9f41944e1e33844c29104e35a205b79566a8.
- Windows EXE: PhotoForge3D_v0.17.exe, conversation attachment ID file_00000000099882108c46520eb49ca725, SHA256 290ab39b23f08fe9d821fa9469e43e5508553c9ddf6b29131f2b7ee59e957f3d.
- Local recorded tests: 125 Go tests x3, 8 Python tests, Windows x64 cross-build. Windows runtime, actual neural paint and external GLB viewer not verified.
- Full source archive includes all prior features and tests. Recover it from the original conversation attachment rather than assuming this remote partial tree is buildable. Verify archive hash before extracting. Do not rerun Apply_Studio_Patches.py over the cumulative V0.17 source.
- GitHub reconciliation: 22/70 exact source file matches; 12 differ; 36 missing. See CONTENTS_CHECKLIST.md and V017_SOURCE_GIT_BLOBS.txt. Do not use this partial branch as the only source yet.
- Direct Git connection failed DNS in the development environment. No binaries or complete archive were uploaded to GitHub. The source archive and EXE remain conversation attachments.

## V0.18 — not approved
Earlier work was interrupted; no recoverable V0.18 code/archive was located in the current environment, only documentation. Reimplement outstanding changes from verified V0.17 if necessary, not from V0.4.
1. Finish full source reconciliation, including Windows UI and all root tests and documentation.
2. Implement optional GPU OpenGL viewport with safe CPU fallback; verify on real Windows and RTX 3050 4GB. Do not claim GPU rendering from compilation alone.
3. Automatic color/material face clustering; preserve original UVs/geometry. Distinguish color grouping from actual semantic AI segmentation. Test real neural paint and four-angle outputs.
4. Blender-inspired workspace organization, modeling/sculpting/shading/animation, customizable panels and controls.
5. Benchmark large meshes, preserve autosave and all existing functionality.
6. Test each batch three times, cross-build x64 EXE, test Windows GUI separately, publish full source and one executable. Maintain patch plan and evidence. No scheduled tasks.
Read AGENTS.md, PATCH_PLAN.md, PROGRESS.md and CONTENTS_CHECKLIST.md before editing. Keep roadmap 004/200 as last remote numbered milestone until reconciliation.


## Complete source import handoff
The original V0.17 ZIP was checked against SHA256 3f2f5b11ac38c335d02efe98863a9f41944e1e33844c29104e35a205b79566a8. Local Go suite passed with count=3, all 8 Python tests passed and Windows GUI x64 cross-build succeeded. Real Windows runtime and live neural generation remain untested.
A local import payload V017_FULL_SOURCE_IMPORT.json was prepared: 108 files, including all 70 source files, all Python tests, notes and logs. SHA256 9f6ddb8397317f1d5ac73514aca969ce4fa13a5eb608eff343d77514d89332f4. It has NOT been uploaded yet; direct Git transport fails DNS and the connector cannot access local binary/text payload bytes directly. Once the owner uploads that single JSON into this exact folder, use GitHub fetch_file to read its UTF-8 content, parse JSON within the tool runtime (do not print the entire payload), validate schema, archive hash, scope and all source hashes against V017_SOURCE_GIT_BLOBS.txt, and use create_blob with encoding=base64 for each item. Verify returned blob SHA-1 before creating any tree. Commit a tree based on the latest branch head, with only PhotoForge3D/ paths; do not force push or overwrite newer conflicting changes. Verify all 70 remote blob IDs and all additional payload items after ref update. Update CONTENTS_CHECKLIST.md and report actual build verification. Preserve live AGENTS.md, PATCH_PLAN.md and PROGRESS.md; archive copies are named V017_ARCHIVE_*. No images or binaries included in import payload; these remain in the original download. Do not begin V0.18 until baseline completeness is verified.


## RESOLVED — source import and next patch
The previously described manual upload is no longer required. Complete V0.17 imported and verified at ee3d6a4267f6bdfdead0d0446652120c24447941. V0.18-A implemented and tested at 153295f148313b9da2172e1716791fb3e0055cc5. Read handoff/V018_A.md and latest PROGRESS.md. Continue patch by patch on photoforge-3d/PhotoForge3D, preserving existing features. Do not restart. Verify each patch with three Go test runs, Python tests, Windows build and matching remote blob hashes. Do not claim native Windows/GPU or real AI inference without evidence. EXE publication separate from source sync; no generated binaries committed.
