param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor.exe'
$Project=Join-Path $Root 'Crossing.uproject'
$Script=Join-Path $PSScriptRoot 'create_opening_map.py'
$UEArgs=@($Project,"-ExecutePythonScript=$Script",'-unattended','-nop4')
if($DryRun){Write-Output "$Editor $($UEArgs -join ' ')";return}
if(!(Test-Path $Editor)){throw 'UnrealEditor.exe missing'}
& $Editor @UEArgs
if($LASTEXITCODE -ne 0){throw "Opening map creation failed: $LASTEXITCODE"}
