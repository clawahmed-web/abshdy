"""Run inside Unreal Editor Python after Generate-OpeningAudio.py.
Creates looping SoundWave assets without replacing existing sound assets.
"""
from pathlib import Path
import unreal

root = Path(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir())) / "GeneratedOpeningAudio"
target = "/Game/Generated/Audio/Opening"
keys = ("FarmDay", "FarmNight", "Canal", "DesertWind", "CityDay", "CityNight", "Interior", "Rain", "Wind", "Exploration", "Mystery", "Tension", "Trust", "Royal")
missing = [key for key in keys if not (root / (key + ".wav")).is_file() and not unreal.EditorAssetLibrary.does_asset_exist(target + "/" + key)]
if missing:
    raise RuntimeError("Generate WAVs first. Missing: " + ", ".join(missing))
for key in keys:
    asset_path = target + "/" + key
    if unreal.EditorAssetLibrary.does_asset_exist(asset_path):
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.SoundWave) or not asset.get_editor_property("looping"):
            raise RuntimeError("Existing audio is not a looping SoundWave; preserved for review: " + asset_path)
        unreal.log("Preserving validated " + asset_path)
        continue
    task = unreal.AssetImportTask()
    task.set_editor_property("filename", str(root / (key + ".wav")))
    task.set_editor_property("destination_path", target)
    task.set_editor_property("destination_name", key)
    task.set_editor_property("automated", True)
    task.set_editor_property("replace_existing", False)
    task.set_editor_property("save", False)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    asset = unreal.EditorAssetLibrary.load_asset(asset_path)
    if not isinstance(asset, unreal.SoundWave):
        raise RuntimeError("SoundWave import failed: " + asset_path)
    asset.set_editor_property("looping", True)
    if not unreal.EditorAssetLibrary.save_loaded_asset(asset):
        raise RuntimeError("SoundWave save failed: " + asset_path)
    unreal.log("Imported looping " + asset_path)
