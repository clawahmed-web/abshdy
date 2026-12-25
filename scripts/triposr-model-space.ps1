# Only the tested official model revision belongs in this manifest.
$TripoSRModelRevision = 'c1cf7716aed5aa6c1c5e174657791ef0e1327bde'

function Get-TripoSRModelAssets {
  @(
    [pscustomobject]@{
      Name = 'config.yaml'
      Bytes = [long]987
      Sha256 = '74ca708ce086bf68e97709ea6b3d91f14717921c04691e84043f0eb8fcc68e62'
    }
    [pscustomobject]@{
      Name = 'model.ckpt'
      Bytes = [long]1677246742
      Sha256 = '429e2c6b22a0923967459de24d67f05962b235f79cde6b032aa7ed2ffcd970ee'
    }
  )
}

function Get-TripoSRDownloadPlan {
  param(
    [Parameter(Mandatory = $true)][string]$ModelRoot,
    [object[]]$Assets = (Get-TripoSRModelAssets)
  )
  $files = @()
  $downloadBytes = [long]0
  foreach ($asset in $Assets) {
    $target = Join-Path $ModelRoot $asset.Name
    if (-not (Test-Path -LiteralPath $target)) {
      $files += $asset.Name
      $downloadBytes += $asset.Bytes
      continue
    }
    $item = Get-Item -LiteralPath $target -ErrorAction Stop
    if ($item.PSIsContainer -or $item.Length -ne $asset.Bytes -or
        (Get-FileHash -LiteralPath $target -Algorithm SHA256 -ErrorAction Stop).Hash -ne $asset.Sha256) {
      throw "The existing $($asset.Name) doesn't match the tested official TripoSR model. Choose a new -ModelRoot or review that file before retrying."
    }
  }
  return [pscustomobject]@{ Files = $files; DownloadBytes = $downloadBytes }
}

function Assert-TripoSRModelSpace {
  param(
    [Parameter(Mandatory = $true)][string]$ModelRoot,
    [Parameter(Mandatory = $true)][long]$DownloadBytes,
    [scriptblock]$GetFreeBytes = {
      param([string]$Root)
      $device = [System.IO.DriveInfo]::new($Root)
      if (-not $device.IsReady) { throw 'The drive is not ready.' }
      return [long]$device.AvailableFreeSpace
    }
  )
  if ($DownloadBytes -le 0) { return }
  $driveRoot = [System.IO.Path]::GetPathRoot([System.IO.Path]::GetFullPath($ModelRoot))
  try {
    $available = & $GetFreeBytes $driveRoot
    if ($null -eq $available -or $available -lt 0) { throw 'Invalid available space.' }
  } catch {
    throw 'Could not check free space for the model folder. Choose a model folder on an available drive.'
  }
  $required = $DownloadBytes + 64MB
  if ($available -lt $required) {
    $needGiB = [Math]::Round($required / 1GB, 2)
    $freeGiB = [Math]::Round($available / 1GB, 2)
    throw "Not enough free space for TripoSR. Need $needGiB GiB including room for download files, but only $freeGiB GiB is available on the model drive."
  }
}
