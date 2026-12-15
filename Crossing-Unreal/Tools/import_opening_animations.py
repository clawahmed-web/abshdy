"""UE editor Python: stage retargeted FBX sequences on the exact imported skeleton."""
import json
import sys
from pathlib import Path
import unreal

sys.path.insert(0, str(Path(__file__).resolve().parent))
from retarget_opening_motion import ROLES, STATES
from opening_retarget_receipt import verify_receipt

ROOT=Path(unreal.Paths.project_dir()).resolve()
LIB=unreal.EditorAssetLibrary
TOOLS=unreal.AssetToolsHelpers.get_asset_tools()


def main():
    verify_receipt(ROOT, ROOT/'Saved/OpeningRetargeted', ROLES, STATES)
    rows=json.loads((ROOT/'Saved/OpeningCharacterImport.json').read_text(encoding='utf-8'))
    jobs=[]
    report_path=ROOT/'Saved/OpeningAnimationImport.json'
    if report_path.exists():
        raise RuntimeError('Archive existing animation report first')
    for role in ROLES:
        matches=[r for r in rows if r['role']==role]
        if len(matches)!=1:
            raise RuntimeError('Expected one reviewed candidate for '+role)
        r=matches[0]
        mesh=LIB.load_asset(r['mesh'])
        skeleton=LIB.load_asset(r['skeleton'])
        if not isinstance(mesh,unreal.SkeletalMesh) or not isinstance(skeleton,unreal.Skeleton) or mesh.get_editor_property('skeleton')!=skeleton:
            raise RuntimeError('Character skeleton mismatch: '+role)
        if unreal.get_editor_subsystem(unreal.SkeletalMeshEditorSubsystem).get_lod_count(mesh)<3:
            raise RuntimeError('Insufficient LODs: '+role)
        folder='/Game/Generated/OpeningArt/Characters/'+role+'/Animations'
        if LIB.does_directory_exist(folder) and LIB.list_assets(folder,recursive=True,include_folder=False):
            raise RuntimeError('Animation staging already populated: '+role)
        for state in STATES:
            source=ROOT/'Saved/OpeningRetargeted'/role/(state+'.fbx')
            if not source.is_file() or source.stat().st_size==0:
                raise RuntimeError('Missing retargeted FBX: '+str(source))
            jobs.append((role,state,source,folder,skeleton))
    report=[]
    for role,state,source,folder,skeleton in jobs:
        ui=unreal.FbxImportUI()
        ui.set_editor_property('automated_import_should_detect_type',False)
        ui.set_editor_property('mesh_type_to_import',unreal.FBXImportType.FBXIT_ANIMATION)
        ui.set_editor_property('import_mesh',False)
        ui.set_editor_property('import_as_skeletal',True)
        ui.set_editor_property('import_animations',True)
        ui.set_editor_property('import_materials',False)
        ui.set_editor_property('import_textures',False)
        ui.set_editor_property('skeleton',skeleton)
        task=unreal.AssetImportTask()
        for key,value in [('filename',str(source)),('destination_path',folder),('destination_name',state),
                          ('automated',True),('replace_existing',False),('save',True),('options',ui)]:
            task.set_editor_property(key,value)
        TOOLS.import_asset_tasks([task])
        candidates=[LIB.load_asset(p) for p in task.get_editor_property('imported_object_paths')]
        clips=[a for a in candidates if isinstance(a,unreal.AnimSequence)]
        if len(clips)!=1 or clips[0].get_editor_property('skeleton')!=skeleton or clips[0].get_name()!=state:
            raise RuntimeError('Unexpected animation import: '+role+'/'+state)
        clip=clips[0]
        if clip.get_play_length()<=0:
            raise RuntimeError('Empty animation: '+role+'/'+state)
        report.append(dict(role=role,state=state,clip=clip.get_path_name(),skeleton=skeleton.get_path_name(),duration_seconds=clip.get_play_length(),review_required=True))
    report_path.write_text(json.dumps(report,indent=2),encoding='utf-8')
    unreal.log('72 animation staging candidates; inspect playback before promotion')


if __name__=='__main__':
    main()
