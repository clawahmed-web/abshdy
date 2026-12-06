[CmdletBinding()]
param(
  [string]$InstallRoot = (Join-Path $env:LOCALAPPDATA 'Abshdy\TripoSR'),
  [string]$ModelRoot = (Join-Path $env:LOCALAPPDATA 'Abshdy\models\TripoSR'),
  [switch]$Yes,
  [switch]$PersistUserEnvironment
)

$ErrorActionPreference = 'Stop'

if (-not $Yes) {
  Write-Host 'This setup downloads the official TripoSR source and pretrained weights to your local AppData folder.'
  Write-Host 'The model files are large, stay on this computer, and are not added to the Abshdy repository.'
  $answer = Read-Host 'Continue? [y/N]'
  if ($answer -notin @('y', 'Y', 'yes', 'YES')) { return }
}

$git = Get-Command git -ErrorAction SilentlyContinue
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $git) { throw 'Install Git for Windows, then run this setup again.' }
if (-not $python) { throw 'Install Python 3.8 or newer, then run this setup again.' }

$InstallRoot = [System.IO.Path]::GetFullPath($InstallRoot)
$ModelRoot = [System.IO.Path]::GetFullPath($ModelRoot)
$repositoryRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
function Test-IsWithinDirectory([string]$candidate, [string]$parent) {
  $normalizedParent = $parent.TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
  return $candidate.Equals($parent, [System.StringComparison]::OrdinalIgnoreCase) -or
    $candidate.StartsWith($normalizedParent, [System.StringComparison]::OrdinalIgnoreCase)
}
if (Test-IsWithinDirectory $InstallRoot $repositoryRoot -or Test-IsWithinDirectory $ModelRoot $repositoryRoot) {
  throw 'Keep downloaded source and model files outside the Abshdy repository.'
}
if (Test-IsWithinDirectory $InstallRoot $ModelRoot -or Test-IsWithinDirectory $ModelRoot $InstallRoot) {
  throw 'Keep the TripoSR source folder and model folder separate.'
}
$venvPython = Join-Path $InstallRoot '.venv\Scripts\python.exe'
$sourceScript = Join-Path $InstallRoot 'run.py'

$pythonVersion = & $python.Source -c 'import sys; print("%d.%d" % sys.version_info[:2])'
if ($LASTEXITCODE -ne 0) { throw 'Could not start Python.' }
$versionParts = $pythonVersion.Trim().Split('.')
if ([int]$versionParts[0] -lt 3 -or ([int]$versionParts[0] -eq 3 -and [int]$versionParts[1] -lt 8)) {
  throw 'TripoSR requires Python 3.8 or newer.'
}

$parent = Split-Path -Parent $InstallRoot
New-Item -ItemType Directory -Path $parent -Force | Out-Null
if (-not (Test-Path -LiteralPath $InstallRoot)) {
  & $git.Source clone --depth 1 https://github.com/VAST-AI-Research/TripoSR.git $InstallRoot
  if ($LASTEXITCODE -ne 0) { throw 'Could not download the official TripoSR source.' }
} elseif (-not (Test-Path -LiteralPath $sourceScript -PathType Leaf)) {
  throw 'The install folder already exists but does not contain run.py. Choose a different -InstallRoot.'
}

if (-not (Test-Path -LiteralPath $venvPython -PathType Leaf)) {
  & $python.Source -m venv (Join-Path $InstallRoot '.venv')
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the isolated TripoSR Python environment.' }
}

& $venvPython -c 'import torch; print(torch.__version__); print("CUDA available:", torch.cuda.is_available())' 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host ''
  Write-Host 'Install the GPU-enabled PyTorch build that matches this computer from https://pytorch.org/get-started/locally/.'
  Write-Host 'Copy the command selected on that page, but use this isolated Python instead of its pip3 command:'
  Write-Host ('& ' + (ConvertTo-Json -Compress $venvPython) + ' -m pip install')
  Write-Host 'Then run setup-triposr.ps1 again.'
  exit 2
}

& $venvPython -m pip install --upgrade setuptools
if ($LASTEXITCODE -ne 0) { throw 'Could not update setuptools in the isolated environment.' }
& $venvPython -m pip install -r (Join-Path $InstallRoot 'requirements.txt')
if ($LASTEXITCODE -ne 0) { throw 'TripoSR dependency installation failed. Review the error, fix the Python environment, and rerun this setup.' }

New-Item -ItemType Directory -Path $ModelRoot -Force | Out-Null
& $venvPython -c 'import sys; from huggingface_hub import snapshot_download; snapshot_download(repo_id="stabilityai/TripoSR", local_dir=sys.argv[1])' $ModelRoot
if ($LASTEXITCODE -ne 0) { throw 'Could not download the official TripoSR model files.' }
if (-not (Test-Path -LiteralPath (Join-Path $ModelRoot 'config.yaml') -PathType Leaf) -or
    -not (Test-Path -LiteralPath (Join-Path $ModelRoot 'model.ckpt') -PathType Leaf)) {
  throw 'The downloaded model folder is missing config.yaml or model.ckpt.'
}

& $venvPython $sourceScript --help *> $null
if ($LASTEXITCODE -ne 0) { throw 'TripoSR dependencies did not pass the local command-line check.' }

Write-Host ''
Write-Host 'TripoSR source, Python dependencies, and model files are ready locally.'
if ($PersistUserEnvironment) {
  [Environment]::SetEnvironmentVariable('ABSHDY_TRIPOSR_DIR', $InstallRoot, 'User')
  [Environment]::SetEnvironmentVariable('ABSHDY_TRIPOSR_MODEL_DIR', $ModelRoot, 'User')
  [Environment]::SetEnvironmentVariable('ABSHDY_PYTHON', $venvPython, 'User')
  Write-Host 'Saved the three local paths in this Windows user profile. Restart Abshdy to load them.'
} else {
  Write-Host 'Set these values in the PowerShell window you use to start Abshdy:'
  Write-Host ('$env:ABSHDY_TRIPOSR_DIR = ' + (ConvertTo-Json -Compress $InstallRoot))
  Write-Host ('$env:ABSHDY_TRIPOSR_MODEL_DIR = ' + (ConvertTo-Json -Compress $ModelRoot))
  Write-Host ('$env:ABSHDY_PYTHON = ' + (ConvertTo-Json -Compress $venvPython))
}
Write-Host 'Restart Abshdy, upload a photo, and recheck TripoSR readiness.'
