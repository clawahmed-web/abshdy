"""Run all existing character stages as one batch; then optionally start animation integration."""
import argparse
import json
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
TOOLS=ROOT/'Tools'

def run(args):
    print('>',*map(str,args),flush=True)
    subprocess.run([str(x) for x in args],cwd=ROOT,check=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--blender',required=True,type=Path)
    p.add_argument('--out',type=Path,default=ROOT/'Saved/KhaledIntegrated')
    p.add_argument('--check-only',action='store_true')
    p.add_argument('--start-animation',action='store_true')
    p.add_argument('--render-review',action='store_true',help='Render reference and integrated candidate from four sides')
    p.add_argument('--source-fbx',type=Path,default=ROOT/'ThirdParty/Rocketbox/Khaled/Export/Male_Adult_01_facial.fbx',help='Original source FBX to inventory before modifying wardrobe')
    a=p.parse_args()
    run(['node',TOOLS/'verify_khaled_integrated.cjs'])
    run([sys.executable,TOOLS/'test_khaled_face_policy.py'])
    if a.check_only: return
    if not a.blender.is_file(): raise RuntimeError('Blender executable missing')
    if a.out.exists(): raise RuntimeError('Refusing existing batch output')
    if a.start_animation and (ROOT/'Saved/OpeningRetargeted').exists():
        raise RuntimeError('Archive previous retarget output before starting a fresh batch')
    a.out.mkdir(parents=True)
    audit=a.out/'SourceMeshAudit.json'
    run([a.blender,'--background','--python-exit-code','1','--python',TOOLS/'inspect_khaled_source.py','--','--input',a.source_fbx,'--out',audit])
    audit_data=json.loads(audit.read_text(encoding='utf-8'))
    if audit_data.get('status')!='source_mesh_inventory_complete' or not audit_data.get('meshes'):
        raise RuntimeError('Original source mesh inventory invalid')
    run([sys.executable,TOOLS/'summarize_khaled_source.py','--input',audit,'--json',a.out/'SourceMeshReview.json','--markdown',a.out/'SourceMeshReview.md'])
    names=['Wardrobe','Face','Hair','Lower','Integrated']
    scripts=['stage_khaled_wardrobe.py','stage_khaled_face.py','stage_khaled_hair.py','stage_khaled_lower.py','stage_khaled_integrated.py']
    for i,(name,script) in enumerate(zip(names,scripts)):
        dest=a.out/(name+'.blend')
        args=[a.blender,'--background','--python-exit-code','1','--python',TOOLS/script,'--','--out',dest]
        if i: args+=['--input',a.out/(names[i-1]+'.blend')]
        if i==4: args+=['--report',a.out/'CandidateReport.json']
        run(args)
        if not dest.is_file() or not dest.stat().st_size: raise RuntimeError('Stage did not produce '+name)
    report=json.loads((a.out/'CandidateReport.json').read_text(encoding='utf-8'))
    if report.get('status')!='staged_not_accepted' or len(report.get('candidates',[]))!=7:
        raise RuntimeError('Integrated staging report invalid')
    if a.render_review:
        run([a.blender,'--background','--python-exit-code','1','--python',TOOLS/'render_khaled_review.py','--','--input',a.out/'Integrated.blend','--out',a.out/'Review'])
        review=json.loads((a.out/'Review/Review.json').read_text(encoding='utf-8'))
        if review.get('status')!='rendered_review_required' or len(review.get('renders',[]))!=8 or review.get('approved') is not False:
            raise RuntimeError('Review output invalid')
    if a.start_animation:
        run([a.blender,'--background','--python-exit-code','1','--python',TOOLS/'retarget_opening_motion.py'])
        if not (ROOT/'Saved/OpeningRetargeted/OpeningRetargetReceipt.json').is_file():
            raise RuntimeError('Retarget receipt missing')
    print('Batch staged; no engine or visual acceptance claimed.')

if __name__=='__main__':
    main()
