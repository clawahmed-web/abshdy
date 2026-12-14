param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun,[switch]$Package)
$ErrorActionPreference='Stop'
$Project=(Resolve-Path (Join-Path $PSScriptRoot '..\Crossing.uproject')).Path
$Build=Join-Path $EngineRoot 'Engine\Build\BatchFiles\Build.bat'
$UAT=Join-Path $EngineRoot 'Engine\Build\BatchFiles\RunUAT.bat'
if(!(Test-Path $Build)){throw "UE build tool not found: $Build"}
$Args=@('CrossingEditor','Win64','Development',"-Project=$Project",'-WaitMutex')
if($DryRun){Write-Output "$Build $($Args -join ' ')"; if($Package){Write-Output 'Package requires a verified saved startup map.'};return}
& $Build @Args
if($LASTEXITCODE -ne 0){throw "Build failed: $LASTEXITCODE"}
if($Package){
  $Config=Get-Content (Join-Path (Split-Path $Project) 'Config\DefaultEngine.ini') -Raw
  if($Config -notmatch '(?m)^GameDefaultMap=/Game/'){throw 'Set a verified saved GameDefaultMap before packaging.'}
  if(!(Test-Path $UAT)){throw "RunUAT missing"}
  & $UAT BuildCookRun "-project=$Project" -noP4 -platform=Win64 -clientconfig=Development -build -cook -stage -pak -archive "-archivedirectory=$(Join-Path (Split-Path $Project) 'Builds\Windows')"
  if($LASTEXITCODE -ne 0){throw "Packaging failed: $LASTEXITCODE"}
}
