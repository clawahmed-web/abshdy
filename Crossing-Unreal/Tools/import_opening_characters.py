"""UE5.9 editor Python: import verified Rocketbox reference assets into staging folders."""
import json
from pathlib import Path
import sys
import unreal

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch_opening_characters import plan, valid, ROLES
from opening_material_plan import binding_plan

ROOT = Path(unreal.Paths.project_dir()).resolve()
SOURCE = ROOT / 'Saved/OpeningCharacterSource'
TARGET = '/Game/Generated/OpeningArt/Characters'
LIB = unreal.EditorAssetLibrary
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
SK = unreal.get_editor_subsystem(unreal.SkeletalMeshEditorSubsystem)


def import_task(source, destination, options=None):
    task = unreal.AssetImportTask()
    task.set_editor_property('filename', str(source))
    task.set_editor_property('destination_path', destination)
    task.set_editor_property('automated', True)
    task.set_editor_property('replace_existing', False)
    task.set_editor_property('save', True)
    if options is not None:
        task.set_editor_property('options', options)
    TOOLS.import_asset_tasks([task])
    return [LIB.load_asset(p) for p in task.get_editor_property('imported_object_paths')]


def main():
    manifest = json.loads((ROOT/'Design/OpeningCharacterSources.json').read_text(encoding='utf-8'))
    jobs = plan(manifest, ROLES)
    for role, relative, _, metadata in jobs:
        if not valid(SOURCE/role/relative, metadata):
            raise RuntimeError(f'Unverified source: {role}/{relative}')
    # Preflight every role before importing any asset.
    for role in sorted(ROLES):
        folder = TARGET + '/' + role
        if LIB.does_directory_exist(folder) and LIB.list_assets(folder, recursive=True, include_folder=False):
            raise RuntimeError('Staging folder already populated: ' + folder)
    report = []
    for entry in manifest['characters']:
        role, source = entry['role'], entry['source']
        folder = TARGET + '/' + role
        existing = LIB.list_assets(folder, recursive=True, include_folder=False) if LIB.does_directory_exist(folder) else []
        if existing:
            raise RuntimeError('Staging folder already populated; inspect or choose a fresh checkout: ' + folder)
        texture_paths = {}
        for item_role, relative, _, _ in jobs:
            if item_role == role and relative.startswith('Textures/'):
                assets = import_task(SOURCE/role/relative, folder+'/Textures')
                textures = [a for a in assets if isinstance(a, unreal.Texture2D)]
                if len(textures) != 1:
                    raise RuntimeError('Expected exactly one texture: '+relative)
                texture_paths[Path(relative).stem] = textures[0].get_path_name()
        ui = unreal.FbxImportUI()
        ui.set_editor_property('automated_import_should_detect_type', False)
        ui.set_editor_property('mesh_type_to_import', unreal.FBXImportType.FBXIT_SKELETAL_MESH)
        ui.set_editor_property('import_as_skeletal', True)
        ui.set_editor_property('import_mesh', True)
        ui.set_editor_property('import_materials', True)
        ui.set_editor_property('import_textures', False)
        ui.set_editor_property('import_animations', False)
        data = ui.get_editor_property('skeletal_mesh_import_data')
        data.set_editor_property('import_mesh_lods', True)
        data.set_editor_property('import_morph_targets', True)
        results = import_task(SOURCE/role/'Export'/f'{source}_facial.fbx', folder+'/Meshes', ui)
        candidates = [a for a in results if isinstance(a, unreal.SkeletalMesh)]
        if not candidates:
            raise RuntimeError('No skeletal mesh imported: '+role)
        for mesh in candidates:
            skeleton = mesh.get_editor_property('skeleton')
            lods = SK.get_lod_count(mesh)
            if not skeleton or lods < 1:
                raise RuntimeError('Missing skeleton or LOD data: '+mesh.get_path_name())
            materials = mesh.get_editor_property('materials')
            slots = [str(m.get_editor_property('material_slot_name')) for m in materials]
            bindings = binding_plan(slots, texture_paths)
            for binding in bindings:
                binding['asset_paths'] = {channel: texture_paths[name] for channel, name in binding['textures'].items()}
            report.append({'role':role,'mesh':mesh.get_path_name(),'skeleton':skeleton.get_path_name(),
                           'lods':lods,'material_slots':len(mesh.get_editor_property('materials')),
                           'texture_assets':texture_paths, 'material_binding_plan':bindings,
                           'review_required':True})
    output = ROOT/'Saved/OpeningCharacterImport.json'
    output.write_text(json.dumps(report, indent=2), encoding='utf-8')
    unreal.log('Character staging finished. Review materials, skeleton, LODs and animation before creating profiles: '+str(output))


if __name__ == '__main__':
    main()
