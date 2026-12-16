param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun,[string]$Compiler='',[switch]$Render,[switch]$RequireAnimationAssets)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$MapFile=Join-Path $Root 'Content\Generated\Maps\OpeningDemo.umap'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$Report=Join-Path $Root "Saved\Automation\Crossing-$Stamp"
$Log=Join-Path $Root "Saved\Logs\CrossingTests-$Stamp.log"
$Standalone=Join-Path $Report 'standalone.json'
$TestArgs=@($Project,'-unattended','-nop4','-CrossingOpeningAutomation','-ExecCmds=Automation RunTests Crossing.Opening','-TestExit=Automation Test Queue Empty',"-ReportExportPath=$Report","-abslog=$Log")
if(!$Render){$TestArgs+='-NullRHI'}
$Runner=Join-Path $PSScriptRoot 'run_regression.py'
$RunnerArgs=@($Runner,'--report',$Standalone)
if($Compiler){$RunnerArgs+=@('--compiler',$Compiler)}
if($RequireAnimationAssets){& (Join-Path $PSScriptRoot 'Test-OpeningAnimationAssets.ps1') -EngineRoot $EngineRoot -DryRun:$DryRun}
if($DryRun){Write-Output "python $($RunnerArgs -join ' ')";Write-Output "$Editor $($TestArgs -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw 'UE editor executable missing'}
if(!(Test-Path $MapFile -PathType Leaf)){throw 'OpeningDemo.umap missing: build editor and run Create-OpeningMap.ps1 first'}
& python @RunnerArgs
if($LASTEXITCODE -ne 0){throw 'Standalone C++ regression failed; inspect standalone.json'}
& python (Join-Path $PSScriptRoot 'check_release.py')
if($LASTEXITCODE -ne 0){throw 'Standalone design/source parity failed'}
& python (Join-Path $PSScriptRoot 'test_opening_isolation.py')
if($LASTEXITCODE -ne 0){throw 'Opening isolation test failed'}
& python (Join-Path $PSScriptRoot 'test_verify_opening_report.py')
if($LASTEXITCODE -ne 0){throw 'Automation report gate regression failed'}
& python (Join-Path $PSScriptRoot 'test_verify_ue_report.py')
if($LASTEXITCODE -ne 0){throw 'Extended opening acceptance gate regression failed'}
& $Editor @TestArgs
if($LASTEXITCODE -ne 0){throw "Unreal automation failed: $LASTEXITCODE"}
$Index=Join-Path $Report 'index.json'
if(!(Test-Path $Index -PathType Leaf)){throw 'Unreal report missing'}
& python (Join-Path $PSScriptRoot 'verify_ue_report.py') $Index
if($LASTEXITCODE -ne 0){throw 'Unreal automation report rejected'}
Write-Output "Report: $Report"
Write-Output 'Opening PIE smoke, route acceptance and checkpoint IO reported success. Rendered gameplay, physical input and packaged performance acceptance are still required.'
