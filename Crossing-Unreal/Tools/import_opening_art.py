"""Run in UE editor Python after generating source art; never overwrite authored assets."""
from pathlib import Path
import unreal

ROOT = '/Game/Generated/OpeningArt'
SOURCE = Path(unreal.Paths.project_saved_dir()).resolve() / 'OpeningArtSource'
SURFACES = ('Earth', 'Sand', 'Stone', 'Crop', 'Water', 'Wood', 'Gold', 'Fabric')
LIB = unreal.EditorAssetLibrary
EDIT = unreal.MaterialEditingLibrary
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()


def imported(name, extension, folder, cls, source_dir=SOURCE):
    destination = ROOT + '/' + folder
    path = destination + '/' + name
    asset = LIB.load_asset(path) if LIB.does_asset_exist(path) else None
    if asset is None:
        source = source_dir / (name + extension)
        if not source.is_file():
            raise RuntimeError('Missing source: ' + str(source))
        task = unreal.AssetImportTask()
        task.set_editor_property('filename', str(source))
        task.set_editor_property('destination_path', destination)
        task.set_editor_property('destination_name', name)
        task.set_editor_property('automated', True)
        task.set_editor_property('replace_existing', False)
        task.set_editor_property('save', True)
        TOOLS.import_asset_tasks([task])
        asset = LIB.load_asset(path)
    if not isinstance(asset, cls):
        raise RuntimeError('Incorrect or missing imported asset: ' + path)
    return asset


def material(name, texture):
    folder = ROOT + '/Materials'
    path = folder + '/M_' + name
    if LIB.does_asset_exist(path):
        if not isinstance(LIB.load_asset(path), unreal.MaterialInterface):
            raise RuntimeError('Wrong material asset type: ' + path)
        return
    mat = TOOLS.create_asset('M_' + name, folder, unreal.Material, unreal.MaterialFactoryNew())
    if not mat:
        raise RuntimeError('Material creation failed: ' + path)
    mat.set_editor_property('two_sided', name == 'Crop')
    uv = EDIT.create_material_expression(mat, unreal.MaterialExpressionTextureCoordinate, -600, 0)
    tile = EDIT.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -600, 160)
    tile.set_editor_property('parameter_name', 'Tile')
    tile.set_editor_property('default_value', 1.0)
    mult = EDIT.create_material_expression(mat, unreal.MaterialExpressionMultiply, -400, 0)
    sample = EDIT.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -200, 0)
    sample.set_editor_property('texture', texture)
    EDIT.connect_material_expressions(uv, '', mult, 'A')
    EDIT.connect_material_expressions(tile, '', mult, 'B')
    EDIT.connect_material_expressions(mult, '', sample, 'UVs')
    EDIT.connect_material_property(sample, 'RGB', unreal.MaterialProperty.MP_BASE_COLOR)
    rough = EDIT.create_material_expression(mat, unreal.MaterialExpressionConstant, -200, 240)
    rough.set_editor_property('r', .22 if name == 'Water' else .38 if name == 'Gold' else .85)
    EDIT.connect_material_property(rough, '', unreal.MaterialProperty.MP_ROUGHNESS)
    metal = EDIT.create_material_expression(mat, unreal.MaterialExpressionConstant, -200, 360)
    metal.set_editor_property('r', .7 if name == 'Gold' else 0.)
    EDIT.connect_material_property(metal, '', unreal.MaterialProperty.MP_METALLIC)
    EDIT.recompile_material(mat)
    if not LIB.save_loaded_asset(mat, False):
        raise RuntimeError('Material save failed: ' + path)


def main():
    for name in SURFACES:
        material(name, imported('T_' + name, '.png', 'Textures', unreal.Texture2D))
    for name in ('Rock', 'Reeds'):
        imported('SM_' + name, '.obj', 'Meshes', unreal.StaticMesh)
    extra_source = Path(unreal.Paths.project_dir()).resolve() / 'ArtSource/OpeningEnvironment'
    for name in ('Wheat','Palm','Jar','Capital','Arch','Crate','Bench','Lantern'):
        imported('SM_' + name, '.obj', 'Meshes', unreal.StaticMesh, extra_source)
    unreal.log('Opening art import finished: 8 textures/materials and 10 meshes checked; inspect assets and shaders.')


if __name__ == '__main__':
    main()
