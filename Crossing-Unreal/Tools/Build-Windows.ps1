param(
 [Parameter(Mandatory=$true)][string]$EngineRoot,
 [switch]$DryRun,
 [switch]$Package,
 [switch]$CreateOpeningMap,
 [ValidateSet('Development','Shipping')][string]$Configuration='Development'
)
$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot
$Project=(Resolve-Path (Join-Path $Root 'Crossing.uproject')).Path
$Build=Join-Path $EngineRoot 'Engine\Build\BatchFiles\Build.bat'
$UAT=Join-Path $EngineRoot 'Engine\Build\BatchFiles\RunUAT.bat'
$Map='/Game/Generated/Maps/OpeningDemo'
$MapFile=Join-Path $Root 'Content\Generated\Maps\OpeningDemo.umap'
$Config=Join-Path $Root 'Config\DefaultEngine.ini'
$Archive=Join-Path $Root ("Builds\Windows\"+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$BuildArgs=@('CrossingEditor','Win64','Development',"-Project=$Project",'-WaitMutex')
$PackageArgs=@('BuildCookRun',"-project=$Project",'-noP4','-platform=Win64',"-clientconfig=$Configuration","-map=$Map",'-build','-cook','-stage','-pak','-archive',"-archivedirectory=$Archive",'-unattended','-utf8output')
if($DryRun){
 Write-Output "$Build $($BuildArgs -join ' ')"
 if($CreateOpeningMap){Write-Output 'Run Create-OpeningMap.ps1 after compiling the editor.'}
 if($Package){Write-Output "Require saved $MapFile; temporarily set OpeningDemo as startup map; $UAT $($PackageArgs -join ' ')"}
 return
}
if(!(Test-Path $Build -PathType Leaf)){throw "UE build tool not found: $Build"}
if($Package -and !(Test-Path $UAT -PathType Leaf)){throw "RunUAT missing: $UAT"}
& $Build @BuildArgs
if($LASTEXITCODE -ne 0){throw "Editor build failed: $LASTEXITCODE"}
if($CreateOpeningMap){
 & (Join-Path $PSScriptRoot 'Create-OpeningMap.ps1') -EngineRoot $EngineRoot
 if(!(Test-Path $MapFile -PathType Leaf)){throw 'OpeningDemo map was not generated.'}
}
if(!$Package){Write-Output 'Editor build passed; packaging not requested.';return}
if(!(Test-Path $MapFile -PathType Leaf)){throw 'OpeningDemo.umap is missing. Run with -CreateOpeningMap and verify PIE first.'}
if(Test-Path $Archive){throw "Archive directory already exists: $Archive"}
# Preserve the original INI bytes. Do not run simultaneous packaging sessions in the same checkout.
$Original=[System.IO.File]::ReadAllBytes($Config)
$Text=[System.IO.File]::ReadAllText($Config)
$Section='[/Script/EngineSettings.GameMapsSettings]'
if(!$Text.Contains($Section)){throw 'GameMapsSettings section missing; refusing to edit startup map.'}
$Updated=[regex]::Replace($Text,'(?m)^\s*GameDefaultMap\s*=.*(?:\r?\n|$)','')
$Updated=[regex]::Replace($Updated,'(?m)^\s*GlobalDefaultGameMode\s*=.*(?:\r?\n|$)','')
$Updated=$Updated.Replace($Section,($Section+"`r`nGameDefaultMap=$Map.OpeningDemo`r`nGlobalDefaultGameMode=/Script/Crossing.CrossingOpeningGameMode"))
$Backup="$Config.crossing-package-backup"
if(Test-Path $Backup){throw "Existing config recovery backup: $Backup. Restore it before retrying."}
[System.IO.File]::WriteAllBytes($Backup,$Original)
try {
 [System.IO.File]::WriteAllText($Config,$Updated,(New-Object System.Text.UTF8Encoding($false)))
 & $UAT @PackageArgs
 if($LASTEXITCODE -ne 0){throw "Packaging failed: $LASTEXITCODE"}
 $Executables=@(Get-ChildItem -Path $Archive -Recurse -File -Filter 'Crossing.exe')
 if($Executables.Count -eq 0){throw "Packaging returned success but Crossing.exe was not found in $Archive"}
 $Executables | ForEach-Object {Write-Output "Packaged: $($_.FullName)"}
 Write-Output 'Packaging succeeded; launch and perform gameplay acceptance before release.'
} finally {
 [System.IO.File]::WriteAllBytes($Config,$Original)
 Remove-Item -LiteralPath $Backup -Force
}
