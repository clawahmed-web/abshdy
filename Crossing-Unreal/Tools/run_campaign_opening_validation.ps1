[CmdletBinding()]
param(
    [string]$Python = "python"
)

$ErrorActionPreference = "Stop"
$toolsDir = $PSScriptRoot
$projectDir = Split-Path -Parent $toolsDir
$campaignPath = Join-Path $projectDir "Design/CampaignOpening.json"
$testDir = Join-Path $toolsDir "tests"
$validator = Join-Path $toolsDir "validate_campaign_opening.py"

if (-not (Test-Path -LiteralPath $campaignPath -PathType Leaf)) {
    throw "CampaignOpening.json was not found at the expected project path."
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

    & $Python -m unittest discover -s $testDir -p "test_campaign_opening_validation.py" -v
    if ($LASTEXITCODE -ne 0) {
        throw "Campaign opening regression tests failed with exit code $LASTEXITCODE."
    }

    & $Python $validator $campaignPath
    if ($LASTEXITCODE -ne 0) {
        throw "Campaign opening data validation failed with exit code $LASTEXITCODE."
    }
}
finally {
    $env:PYTHONPATH = $previousPythonPath
}
