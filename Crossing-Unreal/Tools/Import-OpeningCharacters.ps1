param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Fetch=Join-Path $PSScriptRoot 'fetch_opening_characters.py'
$Import=Join-Path $PSScriptRoot 'import_opening_characters.py'
$Report=Join-Path $Root 'Saved\OpeningCharacterImport.json'
$UEArgs=@($Project,'-run=pythonscript',"-script=$Import",'-unattended','-nop4')
if($DryRun){& python $Fetch --dry-run;if($LASTEXITCODE -ne 0){throw 'Manifest invalid'};Write-Output "$Editor $($UEArgs -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw "Unreal Editor missing: $Editor"}
& python $Fetch
if($LASTEXITCODE -ne 0){throw 'Character source acquisition failed'}
& python $Fetch --verify-only
if($LASTEXITCODE -ne 0){throw 'Character sources failed verification'}
if(Test-Path $Report){throw 'Existing import report; archive it before a fresh staging attempt'}
& $Editor @UEArgs
if($LASTEXITCODE -ne 0){throw "Character import failed: $LASTEXITCODE"}
if(!(Test-Path $Report -PathType Leaf)){throw 'Character import report missing'}
$Rows=@(Get-Content $Report -Raw | ConvertFrom-Json)
foreach($Role in @('Khaled','Traveller','GuardWest','GuardEast','King','Yamen')){
 if(@($Rows|Where-Object {$_.role -eq $Role -and $_.lods -ge 1 -and $_.skeleton}).Count -eq 0){throw "No verified staging candidate for $Role"}
}
Write-Output "Import report: $Report. Manual material, LOD, animation and profile acceptance still required."
