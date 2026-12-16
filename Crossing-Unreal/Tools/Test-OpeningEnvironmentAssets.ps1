param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Report=Join-Path $Root ("Saved\Automation\EnvironmentAssets-"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$Gate=Join-Path $PSScriptRoot 'verify_opening_environment_report.cjs'
$Args=@($Project,'-unattended','-nop4','-NullRHI','-ExecCmds=Automation RunTests Crossing.Assets.OpeningEnvironment','-TestExit=Automation Test Queue Empty',"-ReportExportPath=$Report")
if($DryRun){Write-Output "$Editor $($Args -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw 'Unreal editor missing'}
if(Test-Path $Report){throw 'Report already exists'}
& node $Gate --self-test
if($LASTEXITCODE -ne 0){throw 'Report gate fixture failure'}
& $Editor @Args
if($LASTEXITCODE -ne 0){throw "Environment automation failed: $LASTEXITCODE"}
& node $Gate (Join-Path $Report 'index.json')
if($LASTEXITCODE -ne 0){throw 'Environment/audio report rejected'}
Write-Output "Asset report: $Report"
