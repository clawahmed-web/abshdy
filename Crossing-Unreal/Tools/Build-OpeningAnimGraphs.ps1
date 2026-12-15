param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Gate=Join-Path $PSScriptRoot 'validate_opening_animation_reports.cjs'
& node $Gate --self-test
if($LASTEXITCODE -ne 0){throw 'Animation report gate self-test failed'}
if($DryRun){Write-Output 'Dry-run only; no asset generation or live acceptance';return}
if(!(Test-Path $Editor -PathType Leaf)){throw "Unreal Editor missing: $Editor"}
& node $Gate
if($LASTEXITCODE -ne 0){throw 'Character/animation staging report rejected'}
& $Editor $Project '-run=CrossingBuildOpeningAnimGraphs' '-unattended' '-nop4'
if($LASTEXITCODE -ne 0){throw "Animation graph generation failed: $LASTEXITCODE"}
Write-Output 'Candidate graph generation command succeeded; visual review still required.'
