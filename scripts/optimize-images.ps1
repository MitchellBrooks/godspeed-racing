[CmdletBinding()]
param(
  [ValidateRange(1, 20000)]
  [int]$MaxDimension = 1600,

  [ValidateRange(1, 100)]
  [int]$Quality = 92
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$sourceDirectory = Join-Path $repositoryRoot 'private\assets\img'
$outputDirectory = Join-Path $repositoryRoot 'public\assets\img\web'

if (-not (Test-Path -LiteralPath $sourceDirectory -PathType Container)) {
  throw "Image source directory not found: $sourceDirectory"
}

$sourceFiles = @(
  Get-ChildItem -LiteralPath $sourceDirectory -File |
    Where-Object { $_.Extension -match '^\.(jpg|jpeg|png)$' }
)

if ($sourceFiles.Count -eq 0) {
  throw "No JPEG or PNG source images found in $sourceDirectory"
}

$baseNames = @{}
foreach ($sourceFile in $sourceFiles) {
  $baseNameKey = $sourceFile.BaseName.ToLowerInvariant()
  if ($baseNames.ContainsKey($baseNameKey)) {
    throw "Source filenames must have unique names regardless of extension: $($sourceFile.BaseName)"
  }
  $baseNames[$baseNameKey] = $sourceFile.FullName
}

$jpegEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1

if ($null -eq $jpegEncoder) {
  throw 'A JPEG encoder is not available on this system.'
}

New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null

$results = foreach ($sourceFile in $sourceFiles) {
  $source = $null
  $bitmap = $null
  $graphics = $null
  $encoderParameters = $null

  try {
    $source = [System.Drawing.Image]::FromFile($sourceFile.FullName)

    try {
      $orientation = [BitConverter]::ToUInt16($source.GetPropertyItem(0x0112).Value, 0)
    } catch {
      $orientation = 1
    }

    switch ($orientation) {
      3 { $source.RotateFlip([System.Drawing.RotateFlipType]::Rotate180) }
      6 { $source.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
      8 { $source.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
    }

    $longEdge = [Math]::Max($source.Width, $source.Height)
    $scale = [Math]::Min(1.0, $MaxDimension / [double]$longEdge)
    $width = [Math]::Max(1, [int][Math]::Round($source.Width * $scale))
    $height = [Math]::Max(1, [int][Math]::Round($source.Height * $scale))
    $isPng = $sourceFile.Extension -ieq '.png'
    $outputExtension = if ($isPng) { '.png' } else { '.jpg' }
    $outputName = $sourceFile.BaseName + $outputExtension
    $outputPath = Join-Path $outputDirectory $outputName

    if ($scale -eq 1.0) {
      $source.Dispose()
      $source = $null
      Copy-Item -LiteralPath $sourceFile.FullName -Destination $outputPath -Force
    } else {
      $pixelFormat = if ($isPng) {
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
      } else {
        [System.Drawing.Imaging.PixelFormat]::Format24bppRgb
      }
      $bitmap = New-Object System.Drawing.Bitmap(
        $width,
        $height,
        $pixelFormat
      )
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      if ($isPng) {
        $graphics.Clear([System.Drawing.Color]::Transparent)
      } else {
        $graphics.Clear([System.Drawing.Color]::White)
      }
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $graphics.DrawImage($source, 0, 0, $width, $height)

      if ($isPng) {
        $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
      } else {
        $encoderParameters = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $encoderParameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
          [System.Drawing.Imaging.Encoder]::Quality,
          [long]$Quality
        )
        $bitmap.Save($outputPath, $jpegEncoder, $encoderParameters)
      }
    }

    [PSCustomObject]@{
      Source = $sourceFile.Name
      Output = "public\assets\img\web\$outputName"
      Width = $width
      Height = $height
      SourceKB = [Math]::Round($sourceFile.Length / 1KB)
      WebKB = [Math]::Round((Get-Item -LiteralPath $outputPath).Length / 1KB)
    }
  } finally {
    if ($null -ne $encoderParameters) { $encoderParameters.Dispose() }
    if ($null -ne $graphics) { $graphics.Dispose() }
    if ($null -ne $bitmap) { $bitmap.Dispose() }
    if ($null -ne $source) { $source.Dispose() }
  }
}

$results | Format-Table -AutoSize
