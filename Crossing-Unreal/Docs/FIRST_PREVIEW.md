# First opening preview — integrated build orchestration (partial)
Use a Windows workstation with the project checked out at crossing-unreal, UE5.9, Visual Studio C++ tools, Python, Node and optionally Blender. Close existing Unreal sessions. From Crossing-Unreal:

```powershell
python Tools/test_opening_preview.py
python Tools/opening_preview.py --engine "D:\Epic\UE_5.9" --dry-run
python Tools/opening_preview.py --engine "D:\Epic\UE_5.9"
# Optional fresh reference-character staging (requires Blender and network for textures)
python Tools/opening_preview.py --engine "D:\Epic\UE_5.9" --blender "C:\Program Files\Blender Foundation\Blender\blender.exe"
```
Adjust paths to actual installed executables. Run in Developer PowerShell. The eight-step basic plan builds the opening map, imports environment and ambient audio and runs the opening tests with rendering enabled. The twelve-step reference plan additionally acquires rigged references, retargets and imports all 72 animations, generates candidate graphs and checks the animation assets. It refuses existing character staging; use a fresh checkout or preserve/archive staging explicitly. Existing authored assets are not deliberately overwritten. Profiles remain candidates, not live appearance; custom Khaled wardrobe and approved female traveller still require separate art work/review. The environment and audio imports retain their existing limitations. Source generation tests are not equivalent to Unreal runtime tests.

Receipts and individual subprocess logs are in Saved/Automation/Preview-<UTC stamp>. Failure stops the pipeline, does not delete previous output, and records a blocked status. A passing receipt says commands passed and review required, never visual acceptance, APK, EXE or performance acceptance. The receipt is not a substitute for the Unreal test index and manual review. The process has no automatic release step. Inspect the map World Settings, camera, input, all five existing endpoints, collision, save and audio before packaging. If an editor command hangs, terminate manually and retain logs; no automatic timeout is imposed on builds. Report incomplete if interrupted.

Actual verification in this session: 3 Python unittest methods passed, including plan ordering, argument boundaries, mocked success/failure and no-overwrite behavior. Dry-run and py_compile succeeded in Linux. All 12 committed BVH headers matched expected frame counts (300 frames total). The Blender sibling module import path was corrected, but not exercised in Blender. Windows PowerShell, Blender and Unreal are unavailable; no real orchestration, engine build or rendered preview was performed. Story data unchanged.
