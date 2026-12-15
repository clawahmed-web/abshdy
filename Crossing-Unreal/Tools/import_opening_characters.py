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



def apply_opaque_materials(mesh, materials, bindings, folder):
    """Apply only unambiguous head/body maps; preserve hair and unknown slots."""
    edit = unreal.MaterialEditingLibrary
    applied = []
    cache = {}
    for index, binding in enumerate(bindings):
        if binding['review_required'] or binding['region'] not in ('head', 'body'):
            continue
        region = binding['region']
        if region not in cache:
            name = 'M_' + region
            destination = folder + '/Materials'
            path = destination + '/' + name
            if LIB.does_asset_exist(path):
                raise RuntimeError('Refusing to overwrite material: ' + path)
            maps = {}
            for channel, asset_path in binding['asset_paths'].items():
                tex = LIB.load_asset(asset_path)
                if not isinstance(tex, unreal.Texture2D):
                    raise RuntimeError('Missing texture: ' + asset_path)
                maps[channel] = tex
            if set(maps) != {'color', 'normal', 'specular'}:
                raise RuntimeError('Incomplete material maps: ' + region)
            mat = TOOLS.create_asset(name, destination, unreal.Material, unreal.MaterialFactoryNew())
            if not mat:
                raise RuntimeError('Material creation failed: ' + path)
            for i, (channel, prop) in enumerate((
                ('color', unreal.MaterialProperty.MP_BASE_COLOR),
                ('normal', unreal.MaterialProperty.MP_NORMAL),
                ('specular', unreal.MaterialProperty.MP_SPECULAR),
            )):
                tex = maps[channel]
                if channel == 'normal':
                    tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
                elif channel == 'specular':
                    tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)
                tex.set_editor_property('srgb', channel == 'color')
                tex.set_editor_property('max_texture_size', 2048)
                if not LIB.save_loaded_asset(tex, False):
                    raise RuntimeError('Texture save failed: ' + tex.get_path_name())
                sample = edit.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -300, i*240)
                sample.set_editor_property('texture', tex)
                sampler = {'color': unreal.MaterialSamplerType.SAMPLERTYPE_COLOR,
                           'normal': unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL,
                           'specular': unreal.MaterialSamplerType.SAMPLERTYPE_MASKS}
                sample.set_editor_property('sampler_type', sampler[channel])
                if not edit.connect_material_property(sample, 'R' if channel == 'specular' else 'RGB', prop):
                    raise RuntimeError('Material connection failed: ' + channel)
            edit.recompile_material(mat)
            if not LIB.save_loaded_asset(mat, False):
                raise RuntimeError('Material save failed: ' + path)
            cache[region] = mat
        materials[index].set_editor_property('material_interface', cache[region])
        applied.append(index)
    if applied:
        mesh.set_editor_property('materials', materials)
        if not LIB.save_loaded_asset(mesh, False):
            raise RuntimeError('Mesh material save failed: ' + mesh.get_path_name())
    return applied



def apply_masked_hair(mesh, bindings, folder):
    """Generate provisional masked cards only for explicitly identified hair slots."""
    import re
    indices = [i for i, b in enumerate(bindings)
               if b['region'] == 'opacity' and
               'hair' in re.findall(r'[a-z]+', b['slot'].lower()) and
               set(b['asset_paths']) == {'color'}]
    if not indices:
        return []
    paths = {bindings[i]['asset_paths']['color'] for i in indices}
    if len(paths) != 1:
        raise RuntimeError('Ambiguous hair atlas')
    tex = LIB.load_asset(next(iter(paths)))
    if not isinstance(tex, unreal.Texture2D):
        raise RuntimeError('Missing hair texture')
    destination = folder + '/Materials'
    name = 'M_hair_masked'
    if LIB.does_asset_exist(destination + '/' + name):
        raise RuntimeError('Refusing to replace existing hair material')
    tex.set_editor_property('max_texture_size', 1024)
    tex.set_editor_property('srgb', True)
    tex.set_editor_property('compression_no_alpha', False)
    if not LIB.save_loaded_asset(tex, False):
        raise RuntimeError('Hair texture save failed')
    mat = TOOLS.create_asset(name, destination, unreal.Material, unreal.MaterialFactoryNew())
    if not mat:
        raise RuntimeError('Hair material creation failed')
    mat.set_editor_property('blend_mode', unreal.BlendMode.BLEND_MASKED)
    mat.set_editor_property('two_sided', True)
    mat.set_editor_property('opacity_mask_clip_value', 0.5)
    edit = unreal.MaterialEditingLibrary
    sample = edit.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -300, 0)
    sample.set_editor_property('texture', tex)
    if not edit.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR):
        raise RuntimeError('Hair color connection failed')
    if not edit.connect_material_property(sample, 'A', unreal.MaterialProperty.MP_OPACITY_MASK):
        raise RuntimeError('Hair mask connection failed')
    edit.recompile_material(mat)
    if not LIB.save_loaded_asset(mat, False):
        raise RuntimeError('Hair material save failed')
    materials = mesh.get_editor_property('materials')
    for i in indices:
        materials[i].set_editor_property('material_interface', mat)
    mesh.set_editor_property('materials', materials)
    if not LIB.save_loaded_asset(mesh, False):
        raise RuntimeError('Hair mesh save failed')
    return indices



def ensure_opening_lods(mesh):
    """Preserve authored LODs; request reduction only when fewer than three exist."""
    before = SK.get_lod_count(mesh)
    if before < 1:
        raise RuntimeError('Cannot reduce mesh without base LOD')
    if before >= 3:
        return before, before
    # The editor subsystem owns reduction; a missing reducer must fail explicitly.
    if not SK.regenerate_lod(mesh, new_lod_count=3,
                             regenerate_even_if_imported=False,
                             generate_base_lod=False):
        raise RuntimeError('LOD generation failed: ' + mesh.get_path_name())
    after = SK.get_lod_count(mesh)
    if after < 3:
        raise RuntimeError('LOD generation did not reach target: ' + mesh.get_path_name())
    if not LIB.save_loaded_asset(mesh, False):
        raise RuntimeError('LOD mesh save failed: ' + mesh.get_path_name())
    return before, after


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
            source_lods, lods = ensure_opening_lods(mesh)
            materials = mesh.get_editor_property('materials')
            slots = [str(m.get_editor_property('material_slot_name')) for m in materials]
            bindings = binding_plan(slots, texture_paths)
            for binding in bindings:
                binding['asset_paths'] = {channel: texture_paths[name] for channel, name in binding['textures'].items()}
            applied = apply_opaque_materials(mesh, materials, bindings, folder+'/Meshes/'+mesh.get_name())
            hair = apply_masked_hair(mesh, bindings, folder+'/Meshes/'+mesh.get_name())
            report.append({'role':role,'mesh':mesh.get_path_name(),'skeleton':skeleton.get_path_name(),
                           'lods':lods,'source_lods':source_lods,'material_slots':len(mesh.get_editor_property('materials')),
                           'texture_assets':texture_paths, 'material_binding_plan':bindings,
                           'applied_opaque_slots':applied, 'provisional_hair_slots':hair,
                           'lod_target_met':lods >= 3, 'animation_review_required':True,
                           'review_required':True})
    output = ROOT/'Saved/OpeningCharacterImport.json'
    output.write_text(json.dumps(report, indent=2), encoding='utf-8')
    unreal.log('Character staging finished. Review materials, skeleton, LODs and animation before creating profiles: '+str(output))


if __name__ == '__main__':
    main()
