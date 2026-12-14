"""Run inside Unreal Editor Python, not standard Python. Never overwrites an existing map."""
import json
import os
from pathlib import Path
import unreal
ROOT=Path(__file__).resolve().parents[1]
def build():
    data=json.loads((ROOT/"Design/SceneLayouts.json").read_text(encoding="utf-8"))
    requested={x.strip() for x in os.environ.get("CROSSING_SCENES","").split(",") if x.strip()}
    selected=[s for s in data["scenes"] if not requested or s["id"] in requested]
    if requested and requested != {s["id"] for s in selected}:
        raise ValueError("Unknown scene")
    level=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    meshes={k:unreal.load_asset("/Engine/BasicShapes/"+k.capitalize()) for k in ("cube","sphere")}
    if not all(meshes.values()):
        raise RuntimeError("Engine primitive unavailable")
    if not assets.does_directory_exist("/Game/Generated/Maps"):
        assets.make_directory("/Game/Generated/Maps")
    for scene in selected:
        path="/Game/Generated/Maps/"+scene["id"]
        if assets.does_asset_exist(path):
            unreal.log_warning("Skipping existing map "+path)
            continue
        if not level.new_level(path):
            raise RuntimeError("Cannot create "+path)
        for p in scene["parts"]:
            a=actors.spawn_actor_from_class(unreal.StaticMeshActor,unreal.Vector(*p["pos"]))
            if not a:
                raise RuntimeError("Failed actor: "+p["label"])
            a.set_actor_label(p["label"]+" ["+p["surface"]+"]")
            mesh=a.get_editor_property("static_mesh_component")
            mesh.set_static_mesh(meshes[p["shape"]])
            mesh.set_collision_profile_name("BlockAll" if p["solid"] else "NoCollision")
            a.set_actor_scale3d(unreal.Vector(*(v/100 for v in p["size"])))
        actors.spawn_actor_from_class(unreal.PlayerStart,unreal.Vector(*scene["playerStart"]))
        actors.spawn_actor_from_class(unreal.DirectionalLight,unreal.Vector(0,0,600),unreal.Rotator(0,-48,-35))
        actors.spawn_actor_from_class(unreal.SkyLight,unreal.Vector(0,0,700))
        if not level.save_current_level():
            raise RuntimeError("Map save failed "+path)
        unreal.log("Generated greybox map "+path)
build()
