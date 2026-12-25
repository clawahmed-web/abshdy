param(
  [Parameter(Mandatory = $true)]
  [string]$OutputDirectory
)

$ErrorActionPreference = "Stop"
if (-not (Test-Path -LiteralPath $OutputDirectory -PathType Container)) {
  throw "Output directory must already exist."
}

$arabic = -join [char[]](0x0647,0x0630,0x0627,0x0020,0x0643,0x062a,0x0627,0x0628,0x0020,0x0639,0x0644,0x0649,0x0020,0x0627,0x0644,0x0631,0x0641)
$fixtures = @(
  [pscustomobject]@{ Name = "english-printed"; Text = "The book is on the shelf."; Size = 64; Dpi = 300; Direction = "ltr" },
  [pscustomobject]@{ Name = "arabic-printed"; Text = $arabic; Size = 64; Dpi = 300; Direction = "rtl" },
  [pscustomobject]@{ Name = "english-low-resolution"; Text = "The book is on the shelf."; Size = 20; Dpi = 96; Direction = "ltr" },
  [pscustomobject]@{ Name = "arabic-low-resolution"; Text = $arabic; Size = 20; Dpi = 96; Direction = "rtl" }
)

Add-Type -AssemblyName System.Drawing
$destination = [System.IO.Path]::GetFullPath($OutputDirectory)
foreach ($fixture in $fixtures) {
  $bitmap = [System.Drawing.Bitmap]::new(1600, 220)
  $graphics = $null
  $font = $null
  $format = $null
  try {
    $bitmap.SetResolution([single]$fixture.Dpi, [single]$fixture.Dpi)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.Clear([System.Drawing.Color]::White)
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $font = [System.Drawing.Font]::new("Arial", [single]$fixture.Size, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $format = [System.Drawing.StringFormat]::new()
    $format.Alignment = [System.Drawing.StringAlignment]::Near
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    if ($fixture.Direction -eq "rtl") {
      $format.FormatFlags = [System.Drawing.StringFormatFlags]::DirectionRightToLeft
    }
    $layout = [System.Drawing.RectangleF]::new(12, 12, 1576, 196)
    $graphics.DrawString($fixture.Text, $font, [System.Drawing.Brushes]::Black, $layout, $format)
    $outputPath = Join-Path $destination ($fixture.Name + ".png")
    $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    if ($format) { $format.Dispose() }
    if ($font) { $font.Dispose() }
    if ($graphics) { $graphics.Dispose() }
    $bitmap.Dispose()
  }
}
