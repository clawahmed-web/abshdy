"""Run independent C++ policy tests. No Unreal runtime acceptance is implied."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    'CivilianPolicy', 'OpeningAbilities', 'OpeningActivityClock', 'OpeningAction', 'OpeningAudio', 'OpeningChoicePlan',
    'OpeningCinematics', 'OpeningClipPolicy', 'OpeningPlaybackPolicy', 'OpeningClock', 'OpeningDialogue', 'OpeningEnvironment',
    'OpeningFrameSample', 'OpeningHistory', 'OpeningIntegration', 'OpeningInventory', 'OpeningMap',
    'OpeningMotion', 'OpeningPresentationPolicy', 'OpeningNeeds', 'OpeningQuests', 'OpeningReactions', 'OpeningReplay',
    'OpeningRelationships', 'OpeningSchedule', 'OpeningSecrets', 'OpeningSettings',
    'OpeningStreaming', 'OpeningWeather',
}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compiler', default=os.environ.get('CXX', ''))
    parser.add_argument('--only', nargs='+', choices=sorted(EXPECTED), help='Explicit partial run')
    parser.add_argument('--report', type=Path, default=ROOT/'Saved/Automation/Standalone/report.json')
    args = parser.parse_args()
    compiler = args.compiler or next((c for c in ('g++', 'clang++', 'cl') if shutil.which(c)), '')
    if not compiler or not shutil.which(compiler):
        parser.error('Install g++, clang++, or run from a Visual Studio Developer PowerShell with cl.exe available')
    tests = {p.stem.removeprefix('Test-'): p for p in (ROOT/'Tools').glob('Test-*.cpp')}
    wanted = set(args.only) if args.only else EXPECTED | tests.keys()
    results = []
    msvc = Path(compiler).stem.lower() == 'cl'
    with tempfile.TemporaryDirectory(prefix='crossing-regression-') as temporary:
        work = Path(temporary)
        for name in sorted(wanted):
            source = tests.get(name)
            if not source:
                results.append({'test':name,'status':'missing'}); continue
            exe = work/(name+'.exe')
            command = [compiler,'/nologo','/std:c++17','/EHsc','/W4','/WX','/UNDEBUG','/utf-8','/I'+str(ROOT/'Source/Crossing/Public'),str(source),'/Fe:'+str(exe),'/Fo:'+str(work/(name+'.obj'))] if msvc else [compiler,'-std=c++17','-Wall','-Wextra','-Werror','-UNDEBUG','-I'+str(ROOT/'Source/Crossing/Public'),str(source),'-o',str(exe)]
            try:
                build = subprocess.run(command,cwd=work,capture_output=True,text=True,errors='replace',timeout=90)
                if build.returncode:
                    result = {'test':name,'status':'compile_failed','output':build.stdout+build.stderr}
                else:
                    run = subprocess.run([str(exe)],cwd=work,capture_output=True,text=True,errors='replace',timeout=90)
                    result = {'test':name,'status':'passed' if run.returncode==0 else 'failed','output':run.stdout+run.stderr}
            except (OSError,subprocess.TimeoutExpired) as exc:
                result = {'test':name,'status':'error','output':str(exc)}
            results.append(result)
            print(name, result['status'], result.get('output','').strip(), flush=True)
    report={'scope':'partial' if args.only else 'all standalone C++ policies','compiler':compiler,'passed':sum(x['status']=='passed' for x in results),'total':len(results),'ue_acceptance':'not tested','tests':results}
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(json.dumps(report,indent=2),encoding='utf-8')
    print(f"{report['passed']}/{report['total']} suites passed; UE acceptance not tested")
    return 0 if results and report['passed']==report['total'] else 1

if __name__=='__main__':
    sys.exit(main())
