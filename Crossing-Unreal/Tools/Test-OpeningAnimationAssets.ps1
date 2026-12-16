param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Report=Join-Path $Root ("Saved\Automation\OpeningAssets-"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$Args=@($Project,'-unattended','-nop4','-NullRHI','-ExecCmds=Automation RunTests Crossing.Assets.OpeningAnimations','-TestExit=Automation Test Queue Empty',"-ReportExportPath=$Report")
if($DryRun){Write-Output "$Editor $($Args -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw 'Unreal editor missing'}
& $Editor @Args
if($LASTEXITCODE -ne 0){throw "Asset automation failed: $LASTEXITCODE"}
& python (Join-Path $PSScriptRoot 'verify_animation_asset_report.py') (Join-Path $Report 'index.json')
if($LASTEXITCODE -ne 0){throw 'Asset report rejected'}
Write-Output "Report: $Report. No visual gameplay acceptance claimed."
