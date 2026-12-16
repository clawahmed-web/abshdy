param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Generator=Join-Path $PSScriptRoot 'generate_opening_art.py'
$Importer=Join-Path $PSScriptRoot 'import_opening_art.py'
$Source=Join-Path $Root 'Saved\OpeningArtSource'
$Args=@($Project,'-run=pythonscript',"-script=$Importer",'-unattended','-nop4')
if($DryRun){Write-Output "python $Generator --out $Source";Write-Output "$Editor $($Args -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw "UnrealEditor-Cmd not found: $Editor"}
& node (Join-Path $PSScriptRoot 'verify_opening_environment.cjs')
if($LASTEXITCODE -ne 0){throw 'Environment mesh or placement verification failed'}
& python $Generator --out $Source
if($LASTEXITCODE -ne 0){throw 'Source art generation failed'}
& $Editor @Args
if($LASTEXITCODE -ne 0){throw "Opening art import failed: $LASTEXITCODE"}
$Art=Join-Path $Root 'Content\Generated\OpeningArt'
foreach($Name in @('Earth','Sand','Stone','Crop','Water','Wood','Gold','Fabric')){
 foreach($Relative in @("Textures\T_$Name.uasset","Materials\M_$Name.uasset")){
  if(!(Test-Path (Join-Path $Art $Relative) -PathType Leaf)){throw "Missing imported asset: $Relative"}
 }
}
foreach($Name in @('Rock','Reeds','Wheat','Palm','Jar','Capital','Arch','Crate','Bench','Lantern')){
 if(!(Test-Path (Join-Path $Art "Meshes\SM_$Name.uasset") -PathType Leaf)){throw "Missing imported mesh: $Name"}
}
Write-Output 'Art assets found on disk; inspect imported meshes, material shaders and gameplay in PIE.'
