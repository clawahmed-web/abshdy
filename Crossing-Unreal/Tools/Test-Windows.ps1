param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun,[string]$Compiler='')
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$Report=Join-Path $Root "Saved\Automation\Crossing-$Stamp"
$Log=Join-Path $Root "Saved\Logs\CrossingTests-$Stamp.log"
$Standalone=Join-Path $Report 'standalone.json'
$TestArgs=@($Project,'-unattended','-nop4','-NullRHI','-ExecCmds=Automation RunTests Crossing','-TestExit=Automation Test Queue Empty',"-ReportExportPath=$Report","-abslog=$Log")
$Runner=Join-Path $PSScriptRoot 'run_regression.py'
$RunnerArgs=@($Runner,'--report',$Standalone)
if($Compiler){$RunnerArgs+=@('--compiler',$Compiler)}
if($DryRun){Write-Output "python $($RunnerArgs -join ' ')";Write-Output "$Editor $($TestArgs -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw 'UE editor executable missing'}
& python @RunnerArgs
if($LASTEXITCODE -ne 0){throw 'Standalone C++ regression failed; inspect standalone.json'}
& python (Join-Path $PSScriptRoot 'check_release.py')
if($LASTEXITCODE -ne 0){throw 'Standalone design/source parity failed'}
& python (Join-Path $PSScriptRoot 'test_opening_isolation.py')
if($LASTEXITCODE -ne 0){throw 'Opening isolation test failed'}
& $Editor @TestArgs
if($LASTEXITCODE -ne 0){throw "Unreal automation failed: $LASTEXITCODE"}
$Index=Join-Path $Report 'index.json'
if(!(Test-Path $Index -PathType Leaf)){throw 'Unreal report missing'}
$Result=Get-Content $Index -Raw | ConvertFrom-Json
if(!$Result.PSObject.Properties['tests'] -or @($Result.tests).Count -eq 0){throw 'No UE tests reported; acceptance failed'}
$Incomplete=@($Result.tests | Where-Object {$_.state -ne 'Success'})
if($Incomplete.Count -gt 0){$Incomplete | Format-Table testDisplayName,state;throw 'UE automation contains unsuccessful/incomplete tests'}
Write-Output "UE automation tests succeeded: $(@($Result.tests).Count). Report: $Report"
Write-Output 'Manual PIE, packaged gameplay and performance acceptance are still required.'
