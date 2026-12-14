param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Report=Join-Path $Root 'Saved\Automation\Crossing'
$Log=Join-Path $Root 'Saved\Logs\CrossingTests.log'
$TestArgs=@($Project,'-unattended','-nop4','-NullRHI','-ExecCmds=Automation RunTests Crossing','-TestExit=Automation Test Queue Empty',"-ReportExportPath=$Report","-abslog=$Log")
if($DryRun){Write-Output "$Editor $($TestArgs -join ' ')";return}
if(!(Test-Path $Editor)){throw 'UE editor executable missing'}
& python (Join-Path $PSScriptRoot 'check_release.py')
if($LASTEXITCODE -ne 0){throw 'Standalone check failed'}
& $Editor @TestArgs
if($LASTEXITCODE -ne 0){throw "Unreal automation failed: $LASTEXITCODE"}
if(!(Test-Path (Join-Path $Report 'index.json'))){throw 'Unreal report missing'}
Write-Output "Inspect test results in $Report before accepting patches."
