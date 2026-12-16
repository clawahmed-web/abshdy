"""Create or validate the opening map in a fresh Unreal Editor process."""
import json
import os
from pathlib import Path
import unreal

MAP = '/Game/Generated/Maps/OpeningDemo'
GAME_MODE = '/Script/Crossing.CrossingOpeningGameMode'


def main():
    content = Path(unreal.Paths.project_content_dir()).resolve()
    map_file = content / 'Generated' / 'Maps' / 'OpeningDemo.umap'
    receipt = os.environ.get('CROSSING_OPENING_MAP_RECEIPT')
    io = unreal.EditorLoadingAndSavingUtils
    actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    gm = unreal.load_class(None, GAME_MODE)
    if not gm:
        raise RuntimeError('Opening GameMode is unavailable; build the editor first')
    unreal.log('Crossing map: GameMode loaded')
    existing = map_file.is_file()
    if existing:
        world = io.load_map(MAP)
        if not world:
            raise RuntimeError('Existing OpeningDemo could not be loaded; preserved')
    else:
        # Configure a transient blank level before its first save.
        world = io.new_blank_map(False)
        if not world:
            raise RuntimeError('Could not create blank opening world')
        world.get_world_settings().set_editor_property('default_game_mode', gm)
        if not actors.spawn_actor_from_class(unreal.PlayerStart, unreal.Vector(0, 0, 110), unreal.Rotator(0, 0, 0)):
            raise RuntimeError('PlayerStart creation failed')
    if world.get_world_settings().get_editor_property('default_game_mode') != gm:
        raise RuntimeError('Incorrect OpeningDemo GameMode; existing map preserved')
    if not any(isinstance(actor, unreal.PlayerStart) for actor in actors.get_all_level_actors()):
        raise RuntimeError('OpeningDemo has no PlayerStart; existing map preserved')
    if not existing:
        map_file.parent.mkdir(parents=True, exist_ok=True)
        if map_file.exists():
            raise RuntimeError('OpeningDemo appeared during creation; refusing overwrite')
        if not io.save_map(world, MAP):
            raise RuntimeError('OpeningDemo save failed')
    if not map_file.is_file() or map_file.stat().st_size == 0:
        raise RuntimeError('Expected nonempty OpeningDemo.umap was not generated')
    if receipt:
        with open(receipt, 'x', encoding='utf-8') as out:
            json.dump({'status': 'map_ready', 'map': MAP, 'game_mode': GAME_MODE, 'existing': existing}, out)
    unreal.log('Crossing map ready: ' + str(map_file))


if __name__ == '__main__':
    main()
