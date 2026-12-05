$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$outDir = Join-Path $PSScriptRoot 'data'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$all = @()
$page = 1
while ($true) {
    $r = Invoke-RestMethod -Uri "https://shaadibox.in/wp-json/wc/store/v1/products?per_page=100&page=$page" -Method Get
    if ($r.Count -eq 0) { break }
    $all += $r
    Write-Host "Page $page : $($r.Count) products"
    if ($r.Count -lt 100) { break }
    $page++
}

$all | ConvertTo-Json -Depth 10 | Set-Content -Path (Join-Path $outDir 'products.json') -Encoding UTF8

$rows = foreach ($p in $all) {
    $cats = (($p.categories | ForEach-Object { $_.name }) -join ' | ')
    $price = $null
    if ($p.prices.price) { $price = [math]::Round([double]$p.prices.price / 100, 2) }
    $reg  = $null
    if ($p.prices.regular_price) { $reg = [math]::Round([double]$p.prices.regular_price / 100, 2) }
    $sale = $null
    if ($p.prices.sale_price) { $sale = [math]::Round([double]$p.prices.sale_price / 100, 2) }
    foreach ($img in $p.images) {
        $fname = ''
        if ($img.src) {
            $fname = ($img.src -split '/')[-1]
            try { $fname = [Uri]::UnescapeDataString($fname) } catch {}
        }
        [PSCustomObject]@{
            ProductID    = $p.id
            ProductName  = $p.name
            Slug         = $p.slug
            Permalink    = $p.permalink
            Currency     = $p.prices.currency_code
            RegularPrice = $reg
            SalePrice    = $sale
            Categories   = $cats
            InStock      = $p.is_in_stock
            ImageAlt     = $img.alt
            ImageFile    = $fname
            ImageURL     = $img.src
        }
    }
}

$rows | Export-Csv -Path (Join-Path $outDir 'products_images.csv') -NoTypeInformation -Encoding UTF8
Write-Host "Total products: $($all.Count)"
Write-Host "Total image rows: $($rows.Count)"
