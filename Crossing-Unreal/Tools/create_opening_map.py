"""Execute in UE Editor Python; makes one saved opening map without overwriting."""
import unreal
path="/Game/Generated/Maps/OpeningDemo"
assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
level=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
if assets.does_asset_exist(path):
    if not level.load_level(path):
        raise RuntimeError("Existing OpeningDemo could not be loaded")
    world=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    gm=unreal.load_class(None,"/Script/Crossing.CrossingOpeningGameMode")
    if not world or not gm or world.get_world_settings().get_editor_property("default_game_mode") != gm:
        raise RuntimeError("Existing OpeningDemo has incorrect GameMode; preserved for review")
    if not any(isinstance(actor, unreal.PlayerStart) for actor in actors.get_all_level_actors()):
        raise RuntimeError("Existing OpeningDemo has no PlayerStart; preserved for review")
    unreal.log("Existing OpeningDemo validated; not overwritten")
else:
    if not assets.does_directory_exist("/Game/Generated/Maps"):
        assets.make_directory("/Game/Generated/Maps")
    if not level.new_level(path):
        raise RuntimeError("Unable to create opening level")
    world=unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    gm=unreal.load_class(None,"/Script/Crossing.CrossingOpeningGameMode")
    if not gm:
        raise RuntimeError("Build CrossingEditor first")
    world.get_world_settings().set_editor_property("default_game_mode",gm)
    if not actors.spawn_actor_from_class(unreal.PlayerStart,unreal.Vector(0,0,110)):
        raise RuntimeError("PlayerStart failed")
    if not level.save_current_level():
        raise RuntimeError("Save failed")
    unreal.log("Saved OpeningDemo; verify PIE before setting project startup map")
