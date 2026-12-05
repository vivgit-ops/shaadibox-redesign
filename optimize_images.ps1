Add-Type -AssemblyName System.Drawing

$folder = "C:\Users\butter\Documents\pythontest\shaadibox redisign\images"
$files = Get-ChildItem $folder -Filter "*.jpg" -File
$files += Get-ChildItem $folder -Filter "*.jpeg" -File
$processed = 0
$skipped = 0
$errors = 0

foreach ($file in $files) {
    try {
        $img = [System.Drawing.Image]::FromFile($file.FullName)
        if ($img.Width -gt 1000) {
            $ratio = 1000 / $img.Width
            $newWidth = 1000
            $newHeight = [int]($img.Height * $ratio)
            
            $bmp = New-Object System.Drawing.Bitmap($newWidth, $newHeight)
            $gfx = [System.Drawing.Graphics]::FromImage($bmp)
            $gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $gfx.DrawImage($img, 0, 0, $newWidth, $newHeight)
            $gfx.Dispose()
            
            $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
            $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 75)
            $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
            
            $tempPath = $file.FullName + ".tmp"
            $bmp.Save($tempPath, $codec, $encoderParams)
            $bmp.Dispose()
            $img.Dispose()
            
            Move-Item $tempPath $file.FullName -Force
            Write-Host "Resized: $($file.Name) ($($img.Width)x$($img.Height) -> ${newWidth}x${newHeight})"
            $processed++
        } else {
            $img.Dispose()
            Write-Host "Skipped (already <= 1000px): $($file.Name) ($($img.Width)x$($img.Height))"
            $skipped++
        }
    } catch {
        Write-Error "Error processing $($file.Name): $_"
        $errors++
        if ($img) { $img.Dispose() }
        if ($bmp) { $bmp.Dispose() }
        if ($gfx) { $gfx.Dispose() }
    }
}

Write-Host "`nSummary:"
Write-Host "  Processed (resized): $processed"
Write-Host "  Skipped (<= 1000px): $skipped"
Write-Host "  Errors: $errors"