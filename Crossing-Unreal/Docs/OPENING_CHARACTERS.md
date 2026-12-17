# Opening rigged character source delivery (P012–P019, partial)

Six genuine Microsoft Rocketbox facial FBX source files are committed under ThirdParty/Rocketbox/<role>/Export in commit 33fa48cacf56ec16e2cfab341a51b254c2f636ab. They are reference human avatars from the upstream clothed, rigged library, not newly modeled or approved period/fantasy costumes. Upstream revision 0943055db6ec570bcef9f2c8b41c9e5467c808f9; MIT license reproduced in ThirdParty/Rocketbox-LICENSE.md. Source: https://github.com/microsoft/Microsoft-Rocketbox . 

Role mappings: Khaled Male_Adult_01, Traveller Male_Adult_03, GuardWest Male_Adult_05, GuardEast Male_Adult_06, King Male_Adult_12, Yamen Male_Adult_15. All six FBX Git blob SHA and sizes verified against upstream and the committed tree (11,557,760 total bytes). No skin/cloth/hair texture files were committed: the 40 associated files are large, pinned in Design/OpeningCharacterSources.json. The source manifest pins all 46 files with source revision, size and blob digest. The acquisition script uses the vendored FBX when present and downloads the remaining textures into Saved/OpeningCharacterSource, verifies size and Git blob digest, rejects corrupted existing files, and cleans failed temporary files. No third-party binaries other than the six FBX sources are claimed obtained.

## Run locally with UE5.9

From Crossing-Unreal:
```powershell
python .\Tools\test_fetch_opening_characters.py
python .\Tools\fetch_opening_characters.py --dry-run
$UE = 'D:\Epic\UE_5.9'
.\Tools\Build-Windows.ps1 -EngineRoot $UE
.\Tools\Import-OpeningCharacters.ps1 -EngineRoot $UE
```
The texture acquisition requires network access. Use a fresh staging folder; the import intentionally refuses to overwrite existing staging assets and stale reports. On partial import, inspect/archive staging assets and restart in a fresh checkout or clear only the staging assets after backing them up. Editor Python import requests skeletal meshes, morph targets, source LODs, and separately imports textures. UE legacy FBX importer compatibility, materials, skin weights and actual LOD import must be checked. The report Saved/OpeningCharacterImport.json lists skeletal mesh paths, skeleton, LOD count and material slots; report availability does not imply visual approval.

## Animation and profiles

Choose each reviewed mesh, check clothing/hair geometry and apply proper texture/normal/opacity maps (hair mask, not opaque cards), calibrate scale and orientation. Create a matching skeleton-specific Animation Blueprint using the existing CrossingOpeningAnimInstance parent and authored/retargeted animation sequences. Import or generate at least 3 LODs for new opening profiles where suitable; check facial morph and material behavior at each LOD. Choose the reviewed animation class and mesh in /Game/Generated/OpeningArt/Profiles/DA_<Role>, set matching CharacterId, MeshTransform, MinimumLODCount=3, ForcedLOD=0 (automatic), bRequireAnimationBlueprint=true. The new shared ResolveForRole rejects missing meshes/skeletons, role mismatch, invalid scale, mismatched/missing required Animation Blueprint and insufficient or out-of-range LODs before mutating either Khaled or NPC appearance. Legacy defaults remain permissive for animation and require at least one LOD. Actual animation sequences, final wardrobe/hair materials and .uasset profiles are not created here.

## Executed tests

4/4 Python unit tests passed for plan selection, manifest rejection, verified fixture acquisition, refusing corrupt existing files and cleanup of incomplete/oversized/corrupt downloads. Final tested downloader/test Git hashes match uploaded source. Six upstream FBX files actually transferred as binary and verified in the branch tree; 14 static source wiring checks passed. The fixture tests do not test downloading real textures. UE5.9 and PowerShell are unavailable; importer, source LODs, skeleton, materials and animation binding have not been executed or visually verified. No final character replacement in PIE, packaged EXE or fully accepted patch is claimed.

## Integrated Khaled visual review (not promoted)
Run `python Tools/build_khaled_integrated.py --blender <absolute Blender executable> --render-review` in a fresh staging directory. The existing five Blender stages assemble the body, facial candidates, hair, upper/lower clothes and accessories, then the new review stage renders reference and combined outfit at 900x1100 from four anatomical viewpoints (eight PNGs total). The separate Review/Khaled_Review.blend preserves original meshes and sets candidate face morphs to 0.5 for inspection; original meshes remain visible so clipping, duplicated hair or clothing can be detected. Studio material-color preview is not final textured art. Review.json records completed output and approved=false. No automatic export or live promotion; the working OpeningDemo remains unchanged. Blender is not installed in the current execution environment, so no actual renders or final mesh claim. Source validation and compilation of Python syntax are separate from Blender execution.
