"""Build the isolated opening preview; never certify visual acceptance."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from datetime import datetime, timezone


def plan(root, engine, blender=None):
    tools = root / 'Tools'
    project = root / 'Crossing.uproject'
    editor = engine / 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe'
    def ps(name, *args):
        return ['powershell.exe', '-NoProfile', '-NonInteractive', '-File', str(tools/name), '-EngineRoot', str(engine), *args]
    def editor_python(name):
        return [str(editor), str(project), '-run=pythonscript', '-script='+str(tools/name), '-unattended', '-nop4']
    rows = [
        ('source_choices', ['node', str(tools/'verify_opening_choice_plan.cjs')]),
        ('source_environment', ['node', str(tools/'verify_opening_environment.cjs')]),
        ('source_motion', ['node', str(tools/'generate_opening_motion.cjs'), '--verify']),
        ('compile_and_map', ps('Build-Windows.ps1', '-CreateOpeningMap')),
        ('environment_import', ps('Import-OpeningArt.ps1')),
        ('audio_source', [sys.executable, str(tools/'Generate-OpeningAudio.py')]),
        ('audio_import', editor_python('Import-OpeningAudio.py')),
        ('environment_asset_tests', ps('Test-OpeningEnvironmentAssets.ps1')),
    ]
    if blender is not None:
        rows += [
            ('character_import', ps('Import-OpeningCharacters.ps1')),
            ('retarget', [str(blender), '--background', '--python-exit-code', '1', '--python', str(tools/'retarget_opening_motion.py'), '--']),
            ('animation_import', editor_python('import_opening_animations.py')),
            ('candidate_graphs', ps('Build-OpeningAnimGraphs.ps1')),
        ]
    rows += [('opening_tests', ps('Test-Windows.ps1', '-Render', *(['-RequireAnimationAssets'] if blender else [])))]
    return rows


def execute(rows, root, report, invoke=subprocess.run):
    report.mkdir(parents=True, exist_ok=False)
    results = []
    def write(status):
        data = {'status': status, 'visual_acceptance': False, 'packaged_build': False, 'steps': results}
        temp = report/'receipt.tmp'
        temp.write_text(json.dumps(data, indent=2), encoding='utf-8')
        temp.replace(report/'receipt.json')
    write('running')
    for name, command in rows:
        results.append({'step': name, 'command': command, 'status': 'running'})
        write('running')
        try:
            with (report/(name+'.log')).open('x', encoding='utf-8') as log:
                invoke(command, cwd=root, stdout=log, stderr=subprocess.STDOUT, check=True)
            results[-1]['status'] = 'passed'
        except (OSError, subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
            results[-1].update(status='failed', error=str(exc))
            write('blocked')
            return False
        write('running')
    write('automation_commands_passed_review_required')
    return True


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--engine', type=Path, required=True)
    p.add_argument('--blender', type=Path)
    p.add_argument('--dry-run', action='store_true')
    a = p.parse_args()
    root = Path(__file__).resolve().parents[1]
    engine = a.engine.resolve()
    blender = a.blender.resolve() if a.blender else None
    rows = plan(root, engine, blender)
    if a.dry_run:
        print(json.dumps(rows, indent=2))
        return 0
    if os.name != 'nt':
        p.error('Actual preview build requires a Windows Unreal workstation; use --dry-run here')
    for name in ('powershell.exe', 'node', 'python'):
        if not shutil.which(name): p.error('Missing command: '+name)
    for relative in ('Engine/Build/BatchFiles/Build.bat', 'Engine/Binaries/Win64/UnrealEditor.exe', 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe'):
        if not (engine/relative).is_file(): p.error('Missing engine tool: '+relative)
    if blender:
        if not blender.is_file(): p.error('Missing Blender executable')
        for relative in ('Saved/OpeningCharacterImport.json', 'Saved/OpeningRetargeted', 'Saved/OpeningAnimationImport.json', 'Content/Generated/OpeningArt/Characters'):
            if (root/relative).exists(): p.error('Existing staging; preserve/archive it before a new full run: '+relative)
    stamp = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S-%f')
    report = root/'Saved/Automation'/('Preview-'+stamp)
    ok = execute(rows, root, report)
    print('Preview receipt:', report/'receipt.json')
    print('Candidate profiles are NOT promoted. Manual visual and physical-input review remains required.')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
