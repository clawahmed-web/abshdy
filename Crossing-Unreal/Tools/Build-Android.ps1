param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun,[switch]$WindowsAccepted)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$UAT=Join-Path $EngineRoot 'Engine\Build\BatchFiles\RunUAT.bat'
$Out=Join-Path $Root 'Builds\Android'
$BuildArgs=@('BuildCookRun',"-project=$Project",'-noP4','-platform=Android','-cookflavor=ASTC','-clientconfig=Development','-build','-cook','-stage','-pak','-archive',"-archivedirectory=$Out")
if($DryRun){Write-Output "$UAT $($BuildArgs -join ' ')";return}
if(!(Test-Path $UAT)){throw 'RunUAT missing'}
if(!$WindowsAccepted){throw 'Windows acceptance must be explicitly confirmed'}
$Config=Get-Content (Join-Path $Root 'Config\DefaultEngine.ini') -Raw
if($Config -notmatch '(?m)^GameDefaultMap=/Game/'){throw 'Configure a saved verified startup map'}
& $UAT @BuildArgs
if($LASTEXITCODE -ne 0){throw "Android packaging failed: $LASTEXITCODE"}
Get-ChildItem $Out -Recurse -Filter *.apk
