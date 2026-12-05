$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$root = $PSScriptRoot
$imgDir = Join-Path $root 'images'
New-Item -ItemType Directory -Force -Path $imgDir | Out-Null
$htmlPath = Join-Path $root 'index.html'
$html = Get-Content -LiteralPath $htmlPath -Raw -Encoding UTF8

$urls = New-Object 'System.Collections.Generic.HashSet[string]'
[regex]::Matches($html, 'https://shaadibox\.in/wp-content/uploads/[^"\\ ]+') | ForEach-Object { [void]$urls.Add($_.Value) }
Write-Host ("Unique image URLs found: {0}" -f $urls.Count)

$invalidChars = [regex]::Escape(-join [IO.Path]::GetInvalidFileNameChars())
$map = @{}
foreach ($u in $urls) {
    $uri = [Uri]$u
    $base = [Uri]::UnescapeDataString([IO.Path]::GetFileName($uri.AbsolutePath))
    $base = [regex]::Replace($base, "[$invalidChars]", '_')
    if ($map.ContainsKey($base) -and $map[$base] -ne $u) {
        $parts = $uri.AbsolutePath.Split('/')
        $prefix = ($parts[3..4] -join '_')
        $base = $prefix + '_' + [Uri]::UnescapeDataString([IO.Path]::GetFileName($uri.AbsolutePath))
        $base = [regex]::Replace($base, "[$invalidChars]", '_')
        $i = 2
        while ($map.ContainsKey($base) -and $map[$base] -ne $u) { $base = $i.ToString() + '_' + $base; $i++ }
    }
    if (-not $map.ContainsKey($base)) { $map[$base] = $u }
}
Write-Host ("Unique local filenames: {0}" -f $map.Count)

$ok = 0; $fail = 0; $skipped = 0
foreach ($k in $map.Keys) {
    $dest = Join-Path $imgDir $k
    if (Test-Path -LiteralPath $dest) { $skipped++; continue }
    try {
        Invoke-WebRequest -Uri $map[$k] -OutFile $dest -UseBasicParsing -TimeoutSec 30
        $ok++
    } catch {
        $fail++
        Write-Host ("FAIL: {0}" -f $map[$k])
    }
}
Write-Host ("Downloaded: {0}, Skipped (already existed): {1}, Failed: {2}" -f $ok, $skipped, $fail)

$sorted = $map.GetEnumerator() | Sort-Object { $_.Value.Length } -Descending
foreach ($kv in $sorted) {
    $html = $html.Replace($kv.Value, 'images/' + $kv.Key)
}
Set-Content -LiteralPath $htmlPath -Value $html -Encoding UTF8

$remaining = ([regex]::Matches($html, 'https://shaadibox\.in/wp-content/uploads/')).Count
$localRefs = ([regex]::Matches($html, 'images/')).Count
Write-Host ("Remaining remote image refs: {0}" -f $remaining)
Write-Host ("Local image refs in HTML: {0}" -f $localRefs)
$totalKB = [math]::Round((Get-ChildItem $imgDir | Measure-Object Length -Sum).Sum / 1KB)
Write-Host ("images folder size: {0} KB" -f $totalKB)