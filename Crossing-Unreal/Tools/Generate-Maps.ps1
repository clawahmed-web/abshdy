param([Parameter(Mandatory=$true)][string]$EngineRoot,[string[]]$Scene=@(),[switch]$DryRun)
$ErrorActionPreference='Stop'
$Project=(Resolve-Path (Join-Path $PSScriptRoot '..\Crossing.uproject')).Path
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Script=(Join-Path $PSScriptRoot 'generate_scene_maps.py')
$env:CROSSING_SCENES=$Scene -join ','
if($DryRun){
  $DryArgs=@()
  foreach($Id in $Scene){$DryArgs+=@('--scene',$Id)}
  & python (Join-Path $PSScriptRoot 'scene_layouts.py') @DryArgs
  if($LASTEXITCODE -ne 0){throw 'Layout validation failed'}
  return
}
if(!(Test-Path $Editor)){throw "UnrealEditor-Cmd not found: $Editor"}
& $Editor $Project '-run=pythonscript' "-script=$Script" '-unattended' '-nop4'
if($LASTEXITCODE -ne 0){throw "Editor command failed: $LASTEXITCODE"}
