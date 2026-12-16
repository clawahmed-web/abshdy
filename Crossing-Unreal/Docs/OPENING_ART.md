# Opening visual art integration — P012/P015/P033/P036/P073/P074/P086 (partial)

## Delivered source assets and code

Tools/generate_opening_art.py deterministically writes eight original 256x256 RGB PNG source textures (Earth, Sand, Stone, Crop, Water, Wood, Gold, Fabric) and two low-poly OBJ source meshes (irregular closed Rock and Reed clusters with UVs). These are procedural stylized assets, not scans or photorealistic models. The generator and tests are committed; the generated binaries are produced locally in Saved/OpeningArtSource, not committed as Unreal assets. The generator requires only Python standard library. No external art license is needed for these original assets.

Tools/import_opening_art.py imports source assets into /Game/Generated/OpeningArt/Textures and Meshes and creates eight material assets with color texture sampling, scalar UV tiling and roughness/metallic settings. The crop material is two-sided; Water is an opaque textured surface, not fluid simulation. Existing authored assets at these exact locations are not overwritten. Import-OpeningArt.ps1 generates sources, invokes editor Python and checks the expected asset files exist on disk. UE editor Python, OBJ import compatibility, material compilation and actual disk output have not been verified here.

Runtime GameMode resolves eight surface materials and two decor meshes by their stable paths, or configurable soft-reference overrides. Uses them on selected farm/canal, desert/gate, palace/prison pieces without replacing their collision geometry. Additional original rock/reed decor is limited to 14 farm and 12 desert actors, normalized to requested bounds, bottom-aligned, noncolliding, excluded from navigation, and tracked in the streamed cell Geometry array. Existing behavior remains when assets are absent. Color tuning warms the generated desert fallback sun; authored level lights remain untouched. DefaultGame.ini includes the art root for packaging. Additional externally located profile/override dependencies must be verified in cook output.

## Rigged character integration

OpeningAppearanceOverrides maps exact role IDs to existing CrossingAppearanceProfile data assets. Alternatively place these assets at /Game/Generated/OpeningArt/Profiles/DA_<Role>. Roles: Khaled, Traveller, GuardWest, GuardEast, King, Yamen. The player and each newly streamed NPC use their existing ApplyProfile method. The profile must contain the matching CharacterId, a valid skeletal mesh, a skeleton-compatible animation class and appropriate MeshTransform (including scale and ground alignment). Existing proxy bodies are retained when a profile is missing or rejected. Resolve counts are logged and exposed through GetOpeningArtText; they indicate available profile assets, not successful rendering or realism.

No real rigged human meshes, clothing, authored skeletal animation or Animation Blueprint assets have been supplied or created. They remain an explicit art-production/asset-acquisition dependency. Use licensed or original assets only. The native animation parent created previously can be used by an artist-authored compatible Animation Blueprint.

## Executed verification (2026-12-15)

- Actually ran Python unittest: 2/2 methods passed, checking deterministic generation of all 10 source files, PNG dimensions, OBJ UV declarations, indices and closed rock topology. Uploaded generator/test Git blob hashes matched locally tested files (063d410f711f45cd2c7e8f08c95d5fa5618c6520, 2eac4110acef97799efdb7f02dbfc5444367b4ff).
- Actually regenerated all ten files (8 PNG + 2 OBJ) and checked ZIP archive integrity in the local session. The ZIP is a source-art bundle, not a Windows build or .uasset package.
- Re-ran 22/22 standalone C++17 policy suites on the unchanged policy/test inputs (their hashes matched the branch baseline at 81b14584c9cf9450dd9f58fc4a1bc0ee941a69cb). 19 static integration checks passed on uploaded art source. These do not test UE rendering, physics or runtime asset loading.

## Windows UE5.9 workflow

From Crossing-Unreal in Developer PowerShell, after installing the editor and enabling Python Editor Script Plugin:

```powershell
$UE = 'D:\Epic\UE_5.9' # change to installed path
python .\Tools\test_opening_art.py
.\Tools\Build-Windows.ps1 -EngineRoot $UE -CreateOpeningMap
.\Tools\Import-OpeningArt.ps1 -EngineRoot $UE
.\Tools\Test-Windows.ps1 -EngineRoot $UE -Render
```

Close any existing editor before invoking commandlets. Inspect the generated materials and meshes in Content Browser, assign licensed skeletal profiles, verify actual body/animation appearance, material assignment, lighting, scale, floor collision and old-cell decor unloading in PIE. Confirm the log's resolved art counts (8/8, 2/2, 6/6 when all authored profiles exist). Check packaged output and performance on target hardware; do not accept the art based on these counts alone.

UE5.9, PowerShell and a rendering environment are not available in this session. No UE build, visual screenshot, material/mesh import or authored realistic character replacement is claimed verified. Save V9 and story routes are unchanged. No complete patch acceptance.

## Integrated opening environment pass P031–P040 (partial)
Eight original low-detail OBJ meshes with UVs: wheat, palm, jar, column capital, arch, crate, bench, lantern. 35 optional placements across the four existing streamed cells (12/7/10/6); existing decor plus new decor is capped at 32 per cell by the source validator. Actual JavaScript checks: 1396 vertices, 1624 faces, 2882 oriented manifold edges, 5764 UV entries, deterministic generation and seven invalid layouts rejected. These are simple procedural shapes, not finished realistic art. Plant and prop materials use the existing single-material surface system. Native placement table is generated from the JSON layout; optional props use existing noncolliding, no-navigation, cell-owned decoration path. No routes, floor collision, story or save changes. Run node Tools/verify_opening_environment.cjs then Import-OpeningArt.ps1. Node is now required for that wrapper. Unreal imports, render, clipping, orientation and performance have not run. City streets, homes, garden/lake, cave and cloud palace remain pending; no new stages added.

## Integrated lighting / local NPC presentation P041–P050, P073 (partial)
Native policy adds near-player hysteresis (240 cm enter/320 cm exit), same-height local NPC spacing (55 cm), walk/idle hysteresis (7/3 cm/s) and reduced fallback sun/sky indoors. Authored level lights, story, save and legacy market patrol logic are preserved. NPC neighbour checking is intended for the small existing opening population, not a scalable crowd solution; still needs engine profiling, obstacle and NPC collision tests. New dedicated UE asset test Crossing.Assets.OpeningEnvironment checks ten decor meshes, eight materials and eight textures by stable paths after import; does not prove rendering. Compiled and ran standalone C++17 Test-OpeningPresentationPolicy with g++ strict warnings: 154242 assertions/cases reported passed. Engine compilation, actual NPC movement and visual lighting remain pending.
