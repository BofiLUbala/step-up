# Petit serveur statique local pour utiliser STEP-Up en mode simulé (aucune dépendance).
# Usage : powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 5173] [-Open]
param([int]$Port = 5173, [switch]$Open, [string]$Page = "")
$root = $PSScriptRoot
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='application/javascript; charset=utf-8';
            '.json'='application/json'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.ico'='image/x-icon';
            '.md'='text/plain; charset=utf-8'; '.txt'='text/plain; charset=utf-8' }

# Cherche un port libre à partir de $Port
$l = $null
foreach ($p in $Port..($Port + 20)) {
  try {
    $try = New-Object System.Net.HttpListener
    $try.Prefixes.Add("http://localhost:$p/")
    $try.Start(); $l = $try; $Port = $p; break
  } catch { }
}
if (-not $l) { Write-Host "Aucun port libre entre $Port et $($Port + 20)." -ForegroundColor Red; exit 1 }

$url = "http://localhost:$Port/"
Write-Host ""
Write-Host "  STEP-Up (mode simule) est lance : $url" -ForegroundColor Cyan
Write-Host "  Laissez cette fenetre ouverte. Fermez-la pour arreter." -ForegroundColor DarkGray
Write-Host ""
if ($Open) { Start-Process ($url + $Page) }

while ($l.IsListening) {
  $ctx = $l.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ($path -eq '') { $path = 'index.html' }
    # Lien public d'un CV : /cv/<slug> sert la page cv.html (le slug est lu côté navigateur)
    if ($path -match '^cv/[a-z0-9-]+/?$') { $path = 'cv.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if ($file.StartsWith($root) -and (Test-Path $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = $(if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' })
      $ctx.Response.Headers.Add('Cache-Control', 'no-store')
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
  } catch { $ctx.Response.StatusCode = 500 }
  $ctx.Response.Close()
}
