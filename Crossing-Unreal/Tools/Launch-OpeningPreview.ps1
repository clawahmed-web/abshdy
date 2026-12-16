param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=Join-Path $Root 'Crossing.uproject'
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor.exe'
$Map='/Game/Generated/Maps/OpeningDemo'
$MapFile=Join-Path $Root 'Content\Generated\Maps\OpeningDemo.umap'
$Args=@($Project,$Map,'-game','-log','-CrossingOpeningAutomation','-windowed','-ResX=1280','-ResY=720')
if($DryRun){Write-Output "$Editor $($Args -join ' ')";return}
if(!(Test-Path $Editor -PathType Leaf)){throw 'Unreal editor missing'}
if(!(Test-Path $MapFile -PathType Leaf)){throw 'Opening map missing; run opening_preview.py first'}
Write-Output 'Development preview; isolated test saves when automation support is enabled. Candidate art is not promoted.'
& $Editor @Args
if($LASTEXITCODE -ne 0){throw "Opening preview exited with $LASTEXITCODE"}
