param(
    [string]$WorkspaceRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

Add-Type -AssemblyName System.Drawing

$root = (Resolve-Path -LiteralPath $WorkspaceRoot).Path
$primarySymbol = Join-Path $root 'public/brand/logos/fluxivo-symbol-primary.png'
$whiteSymbol = Join-Path $root 'public/brand/logos/fluxivo-symbol-white.png'
$publicIcons = Join-Path $root 'public/brand/icons'
$appDirectory = Join-Path $root 'src/app'

foreach ($source in @($primarySymbol, $whiteSymbol)) {
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
        throw "Ativo oficial ausente: $source"
    }
}

New-Item -ItemType Directory -Force -Path $publicIcons, $appDirectory | Out-Null

function New-FluxivoSquareIcon {
    param(
        [Parameter(Mandatory)] [string]$Source,
        [Parameter(Mandatory)] [string]$Destination,
        [Parameter(Mandatory)] [int]$Size,
        [Parameter(Mandatory)] [double]$ContentScale,
        [string]$Background
    )

    if ($Size -lt 16) {
        throw "Tamanho inválido: $Size"
    }

    if ($ContentScale -le 0 -or $ContentScale -gt 0.8) {
        throw "Escala fora da zona segura: $ContentScale"
    }

    $sourceImage = [System.Drawing.Image]::FromFile($Source)
    $canvas = [System.Drawing.Bitmap]::new(
        $Size,
        $Size,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
    )
    $graphics = [System.Drawing.Graphics]::FromImage($canvas)

    try {
        $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

        if ([string]::IsNullOrWhiteSpace($Background)) {
            $graphics.Clear([System.Drawing.Color]::Transparent)
        }
        else {
            $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml($Background))
        }

        $contentBox = [Math]::Round($Size * $ContentScale)
        $ratio = [Math]::Min(
            $contentBox / $sourceImage.Width,
            $contentBox / $sourceImage.Height
        )
        $width = [Math]::Max(1, [Math]::Round($sourceImage.Width * $ratio))
        $height = [Math]::Max(1, [Math]::Round($sourceImage.Height * $ratio))
        $x = [Math]::Floor(($Size - $width) / 2)
        $y = [Math]::Floor(($Size - $height) / 2)

        $destinationRectangle = [System.Drawing.Rectangle]::new($x, $y, $width, $height)
        $graphics.DrawImage($sourceImage, $destinationRectangle)
        $canvas.Save($Destination, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        $graphics.Dispose()
        $canvas.Dispose()
        $sourceImage.Dispose()
    }
}

$definitions = @(
    @{ Source = $primarySymbol; Destination = (Join-Path $publicIcons 'favicon-16.png'); Size = 16; Scale = 0.76; Background = $null },
    @{ Source = $primarySymbol; Destination = (Join-Path $appDirectory 'icon.png'); Size = 32; Scale = 0.76; Background = $null },
    @{ Source = $primarySymbol; Destination = (Join-Path $appDirectory 'apple-icon.png'); Size = 180; Scale = 0.72; Background = '#F5F9FF' },
    @{ Source = $primarySymbol; Destination = (Join-Path $publicIcons 'pwa-192.png'); Size = 192; Scale = 0.72; Background = '#F5F9FF' },
    @{ Source = $primarySymbol; Destination = (Join-Path $publicIcons 'pwa-512.png'); Size = 512; Scale = 0.72; Background = '#F5F9FF' },
    @{ Source = $whiteSymbol; Destination = (Join-Path $publicIcons 'pwa-maskable-192.png'); Size = 192; Scale = 0.60; Background = '#061B49' },
    @{ Source = $whiteSymbol; Destination = (Join-Path $publicIcons 'pwa-maskable-512.png'); Size = 512; Scale = 0.60; Background = '#061B49' }
)

foreach ($definition in $definitions) {
    New-FluxivoSquareIcon `
        -Source $definition.Source `
        -Destination $definition.Destination `
        -Size $definition.Size `
        -ContentScale $definition.Scale `
        -Background $definition.Background
}

foreach ($definition in $definitions) {
    $image = [System.Drawing.Image]::FromFile($definition.Destination)
    try {
        if ($image.Width -ne $definition.Size -or $image.Height -ne $definition.Size) {
            throw "Dimensão inválida em $($definition.Destination)"
        }

        [PSCustomObject]@{
            Path = $definition.Destination.Substring($root.Length + 1)
            Width = $image.Width
            Height = $image.Height
            Sha256 = (Get-FileHash -LiteralPath $definition.Destination -Algorithm SHA256).Hash
        }
    }
    finally {
        $image.Dispose()
    }
}
