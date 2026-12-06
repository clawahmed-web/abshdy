[CmdletBinding()]
param(
  [string]$InstallRoot = (Join-Path $env:LOCALAPPDATA 'Abshdy\TripoSR'),
  [string]$ModelRoot = (Join-Path $env:LOCALAPPDATA 'Abshdy\models\TripoSR'),
  [switch]$Yes,
  [switch]$PersistUserEnvironment,
  [switch]$InstallCpuPyTorch,
  [switch]$UsePrebuiltSurface
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'triposr-model-space.ps1')

if (-not $Yes) {
  Write-Host 'This setup downloads the official TripoSR source and pretrained weights to your local AppData folder.'
  Write-Host 'The official checkpoint is about 1.68 GB. Setup checks free space before downloading it and keeps it outside the Abshdy repository.'
  $answer = Read-Host 'Continue? [y/N]'
  if ($answer -notin @('y', 'Y', 'yes', 'YES')) { return }
}

$git = Get-Command git -ErrorAction SilentlyContinue
$python = $null
$pythonArgs = @()
$pythonLauncher = Get-Command py -ErrorAction SilentlyContinue
if ($pythonLauncher) {
  foreach ($pythonVersionCandidate in @('-3.11', '-3.12', '-3.10')) {
    & $pythonLauncher.Source $pythonVersionCandidate -c 'import sys; print(sys.version_info[:2])' *> $null
    if ($LASTEXITCODE -eq 0) {
      $python = $pythonLauncher
      $pythonArgs = @($pythonVersionCandidate)
      break
    }
  }
}
if (-not $python) { $python = Get-Command python -ErrorAction SilentlyContinue }
if (-not $git) { throw 'Install Git for Windows, then run this setup again.' }
if (-not $python) { throw 'Install Python 3.10, 3.11, or 3.12, then run this setup again.' }

$InstallRoot = [System.IO.Path]::GetFullPath($InstallRoot)
$ModelRoot = [System.IO.Path]::GetFullPath($ModelRoot)
$repositoryRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
function Test-IsWithinDirectory([string]$candidate, [string]$parent) {
  $normalizedParent = $parent.TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
  return $candidate.Equals($parent, [System.StringComparison]::OrdinalIgnoreCase) -or
    $candidate.StartsWith($normalizedParent, [System.StringComparison]::OrdinalIgnoreCase)
}
if ((Test-IsWithinDirectory $InstallRoot $repositoryRoot) -or (Test-IsWithinDirectory $ModelRoot $repositoryRoot)) {
  throw 'Keep downloaded source and model files outside the Abshdy repository.'
}
if ((Test-IsWithinDirectory $InstallRoot $ModelRoot) -or (Test-IsWithinDirectory $ModelRoot $InstallRoot)) {
  throw 'Keep the TripoSR source folder and model folder separate.'
}
$downloadPlan = Get-TripoSRDownloadPlan -ModelRoot $ModelRoot
Assert-TripoSRModelSpace -ModelRoot $ModelRoot -DownloadBytes $downloadPlan.DownloadBytes
$venvPython = Join-Path $InstallRoot '.venv\Scripts\python.exe'
$sourceScript = Join-Path $InstallRoot 'run.py'

$pythonVersion = & $python.Source @pythonArgs -c 'import sys; print("%d.%d" % sys.version_info[:2])'
if ($LASTEXITCODE -ne 0) { throw 'Could not start Python.' }
if ($pythonVersion.Trim() -notin @('3.10', '3.11', '3.12')) {
  throw 'This TripoSR setup requires Python 3.10, 3.11, or 3.12 for its dependencies.'
}
Write-Host ('Using Python ' + $pythonVersion.Trim() + ' to create the isolated environment.')

$parent = Split-Path -Parent $InstallRoot
New-Item -ItemType Directory -Path $parent -Force | Out-Null
if (-not (Test-Path -LiteralPath $InstallRoot)) {
  & $git.Source clone --depth 1 https://github.com/VAST-AI-Research/TripoSR.git $InstallRoot
  if ($LASTEXITCODE -ne 0) { throw 'Could not download the official TripoSR source.' }
} elseif (-not (Test-Path -LiteralPath $sourceScript -PathType Leaf)) {
  throw 'The install folder already exists but does not contain run.py. Choose a different -InstallRoot.'
}

if (-not (Test-Path -LiteralPath $venvPython -PathType Leaf)) {
  & $python.Source @pythonArgs -m venv (Join-Path $InstallRoot '.venv')
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the isolated TripoSR Python environment.' }
}

$torchCheck = 'import torch; print(torch.__version__); print("CUDA available:", torch.cuda.is_available())'
& $venvPython -c $torchCheck 2>$null
if ($LASTEXITCODE -ne 0) {
  if ($InstallCpuPyTorch) {
    Write-Host ''
    Write-Host 'Installing the official CPU-only PyTorch and TorchVision wheels into the isolated TripoSR environment.'
    & $venvPython -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
    if ($LASTEXITCODE -ne 0) { throw 'Could not install CPU-only PyTorch. Review the pip error, then rerun setup.' }
    & $venvPython -c $torchCheck
    if ($LASTEXITCODE -ne 0) { throw 'CPU-only PyTorch installed but failed its import check.' }
    Write-Host 'CPU-only PyTorch is ready; image reconstruction may be substantially slower than CUDA.'
  } else {
    Write-Host ''
    Write-Host 'Install the GPU-enabled PyTorch build that matches this computer from https://pytorch.org/get-started/locally/.'
    Write-Host 'Copy the command selected on that page, but use this isolated Python instead of its pip3 command:'
    Write-Host ('& ' + (ConvertTo-Json -Compress $venvPython) + ' -m pip install')
    Write-Host 'For a local CPU-only setup, rerun with -InstallCpuPyTorch.'
    Write-Host 'Then run setup-triposr.ps1 again.'
    exit 2
  }
}

$requirements = @(Get-Content -LiteralPath (Join-Path $InstallRoot 'requirements.txt'))
$upstreamRequirements = @(
  foreach ($entry in $requirements) {
    $name = $entry.Trim()
    if (-not $name -or $name.StartsWith('#') -or $name -match 'torchmcubes' -or $name -eq 'gradio') { continue }
    switch ($name) {
      'rembg' { 'rembg[cpu]==2.0.69' }
      'huggingface-hub' { 'huggingface-hub<1' }
      'transformers==4.35.0' { 'transformers==4.38.2' }
      'trimesh==4.0.5' { 'trimesh==4.11.5' }
      default { $name }
    }
  }
)
if ($UsePrebuiltSurface) {
  $upstreamRequirements += 'scikit-image>=0.25,<0.27'
  # OmegaConf's pinned parser is pure Python and is only distributed as source.
  & $venvPython -m pip install --only-binary=:all: --no-binary=antlr4-python3-runtime @upstreamRequirements
} else {
  & $venvPython -m pip install @upstreamRequirements
}
if ($LASTEXITCODE -ne 0) { throw 'TripoSR Python dependencies failed to install. Review the error and rerun this setup.' }

if ($UsePrebuiltSurface) {
  & $venvPython -c 'import torchmcubes' *> $null
  if ($LASTEXITCODE -ne 0) {
    $surfaceAdapter = Join-Path $PSScriptRoot 'triposr-cpu-surface.py'
    $sitePackages = & $venvPython -c 'import sysconfig; print(sysconfig.get_path("purelib"))'
    if ($LASTEXITCODE -ne 0) { throw 'Could not locate the isolated Python package directory.' }
    $surfaceModule = Join-Path $sitePackages.Trim() 'torchmcubes.py'
    if (Test-Path -LiteralPath $surfaceModule) {
      throw 'An existing surface module failed to import. Use a fresh -InstallRoot for prebuilt surface extraction.'
    }
    Copy-Item -LiteralPath $surfaceAdapter -Destination $surfaceModule
    & $venvPython -c 'import torchmcubes; assert torchmcubes.ABSHDY_CPU_SURFACE'
    if ($LASTEXITCODE -ne 0) { throw 'The prebuilt surface extractor failed to import.' }
    Write-Host 'Prebuilt CPU surface extraction is ready in the isolated environment.'
  }
} else {
  $nvcc = Get-Command nvcc -ErrorAction SilentlyContinue
  if (-not $nvcc) {
    Write-Warning 'CUDA Toolkit was not found. PyTorch may still run inference on CUDA, but torchmcubes will use its CPU-only extraction build.'
  }

  & $venvPython -m pip install --upgrade setuptools
  if ($LASTEXITCODE -ne 0) { throw 'Could not update setuptools in the isolated environment.' }
  $buildRequirements = @('scikit-build-core>=1.0', 'pybind11>=2.10', 'cmake>=3.24,<4', 'ninja')
  & $venvPython -m pip install @buildRequirements
  if ($LASTEXITCODE -ne 0) { throw 'Could not install the local torchmcubes build tools.' }
  $torchmcubesRequirement = @($requirements | Where-Object { $_ -match 'torchmcubes' })
  if ($torchmcubesRequirement.Count -ne 1) { throw 'The upstream requirements file does not contain exactly one torchmcubes dependency.' }
  & $venvPython -m pip install --no-build-isolation $torchmcubesRequirement[0]
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not build torchmcubes. On Windows, install Visual Studio Build Tools with the C++ desktop workload and Windows SDK, or rerun with -UsePrebuiltSurface.'
  }
}

New-Item -ItemType Directory -Path $ModelRoot -Force | Out-Null
$downloadPlan = Get-TripoSRDownloadPlan -ModelRoot $ModelRoot
Assert-TripoSRModelSpace -ModelRoot $ModelRoot -DownloadBytes $downloadPlan.DownloadBytes
$modelFiles = @($downloadPlan.Files)
if ($modelFiles.Count -gt 0) {
  Write-Host ('Downloading ' + [Math]::Round($downloadPlan.DownloadBytes / 1GB, 2) + ' GiB of verified TripoSR model assets.')
  & $venvPython -c 'import os,sys; os.environ["HF_HUB_DISABLE_XET"]="1"; from huggingface_hub import snapshot_download; snapshot_download(repo_id="stabilityai/TripoSR", local_dir=sys.argv[1], revision=sys.argv[2], allow_patterns=sys.argv[3:])' $ModelRoot $TripoSRModelRevision @modelFiles
  if ($LASTEXITCODE -ne 0) { throw 'Could not download the official TripoSR model files.' }
}
$verified = Get-TripoSRDownloadPlan -ModelRoot $ModelRoot
if ($verified.Files.Count -gt 0) { throw 'The downloaded model folder is incomplete.' }
$hubCache = Join-Path $ModelRoot 'hub-cache'
& $venvPython -c 'import sys; from huggingface_hub import hf_hub_download; hf_hub_download(repo_id="facebook/dino-vitb16", filename="config.json", cache_dir=sys.argv[1])' $hubCache
if ($LASTEXITCODE -ne 0) { throw 'Could not cache the DINO image encoder configuration for offline reconstruction.' }
# Abshdy uses --no-remove-bg. Import TripoSR without compiling the unused background-removal routines.
$previousNumbaSetting = [Environment]::GetEnvironmentVariable('NUMBA_DISABLE_JIT', 'Process')
try {
  [Environment]::SetEnvironmentVariable('NUMBA_DISABLE_JIT', '1', 'Process')
  & $venvPython $sourceScript --help *> $null
  $helpExitCode = $LASTEXITCODE
} finally {
  [Environment]::SetEnvironmentVariable('NUMBA_DISABLE_JIT', $previousNumbaSetting, 'Process')
}
if ($helpExitCode -ne 0) { throw 'TripoSR dependencies did not pass the local command-line check.' }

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
