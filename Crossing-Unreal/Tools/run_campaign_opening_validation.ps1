[CmdletBinding()]
param(
    [ValidateNotNullOrEmpty()]
    [string]$Python = "python"
)

$ErrorActionPreference = "Stop"
$toolsDir = $PSScriptRoot
$projectDir = Split-Path -Parent $toolsDir
$campaignPath = Join-Path $projectDir "Design/CampaignOpening.json"
$testDir = Join-Path $toolsDir "tests"
$validator = Join-Path $toolsDir "validate_campaign_opening.py"

# Resolve the executable before changing process state. This fails early with a
# useful PowerShell command-resolution error when Python is not installed or
# the caller supplied an invalid executable path.
$pythonCommand = Get-Command -Name $Python -ErrorAction Stop
if ($pythonCommand.CommandType -eq "Alias" -or $pythonCommand.CommandType -eq "Function") {
    throw "Python must resolve to an executable command, not an alias or function."
}
if (-not (Test-Path -LiteralPath $campaignPath -PathType Leaf)) {
    throw "CampaignOpening.json was not found at the expected project path."
}
if (-not (Test-Path -LiteralPath $testDir -PathType Container)) {
    throw "Campaign opening test directory was not found."
}
if (-not (Test-Path -LiteralPath $validator -PathType Leaf)) {
    throw "Campaign opening validator was not found."
}

$previousPythonPath = $env:PYTHONPATH
try {
    $env:PYTHONPATH = if ($previousPythonPath) {
        "$toolsDir$([IO.Path]::PathSeparator)$previousPythonPath"
    } else {
        $toolsDir
    }

    & $pythonCommand.Source -m unittest discover -s $testDir -p "test_campaign_opening_validation.py" -v
    if ($LASTEXITCODE -ne 0) {
        throw "Campaign opening regression tests failed with exit code $LASTEXITCODE."
    }

    & $pythonCommand.Source $validator $campaignPath
    if ($LASTEXITCODE -ne 0) {
        throw "Campaign opening data validation failed with exit code $LASTEXITCODE."
    }
}
finally {
    $env:PYTHONPATH = $previousPythonPath
}
