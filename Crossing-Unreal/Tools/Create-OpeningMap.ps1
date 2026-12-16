param([Parameter(Mandatory=$true)][string]$EngineRoot,[switch]$DryRun,[string]$ProjectRoot=(Split-Path $PSScriptRoot))
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $ProjectRoot).Path
$Editor=Join-Path $EngineRoot 'Engine\Binaries\Win64\UnrealEditor.exe'
$Project=Join-Path $Root 'Crossing.uproject'
$Script=Join-Path $PSScriptRoot 'create_opening_map.py'
$MapFile=Join-Path $Root 'Content\Generated\Maps\OpeningDemo.umap'
$LogDir=Join-Path $Root 'Saved\Logs'
$Stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$Log=Join-Path $LogDir "OpeningMap-$Stamp.log"
$Receipt=Join-Path $LogDir "OpeningMap-$Stamp.json"
$UEArgs=@(('"'+$Project+'"'),('-ExecutePythonScript="'+$Script+'"'),'-unattended','-nop4','-NoSplash',('-abslog="'+$Log+'"'))
if($DryRun){Write-Output "$Editor $($UEArgs -join ' ')";return}
foreach($File in @($Editor,$Project,$Script)){if(!(Test-Path -LiteralPath $File -PathType Leaf)){throw "Required file missing: $File"}}
if(Get-Process -Name UnrealEditor,UnrealEditor-Cmd -ErrorAction SilentlyContinue){throw 'Close all Unreal Editor windows before creating the map.'}
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
$Previous=$env:CROSSING_OPENING_MAP_RECEIPT
Write-Host "Map editor log: $Log"
try {
 $env:CROSSING_OPENING_MAP_RECEIPT=$Receipt
 $Process=Start-Process -FilePath $Editor -ArgumentList $UEArgs -WorkingDirectory $Root -Wait -PassThru
 if($Process.ExitCode -ne 0){throw "Opening map editor failed: $($Process.ExitCode). See $Log"}
 if(!(Test-Path -LiteralPath $Receipt -PathType Leaf)){throw "Map Python did not report success. See $Log"}
 $Result=Get-Content -LiteralPath $Receipt -Raw | ConvertFrom-Json
 if($Result.status -ne 'map_ready' -or $Result.map -ne '/Game/Generated/Maps/OpeningDemo' -or $Result.game_mode -ne '/Script/Crossing.CrossingOpeningGameMode'){throw "Unexpected map receipt: $Receipt"}
 if(!(Test-Path -LiteralPath $MapFile -PathType Leaf) -or (Get-Item -LiteralPath $MapFile).Length -le 0){throw "OpeningDemo map missing or empty. See $Log"}
 Write-Host "OpeningDemo ready: $MapFile"
} finally {
 $env:CROSSING_OPENING_MAP_RECEIPT=$Previous
}
