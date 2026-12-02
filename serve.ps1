# Petit serveur statique local pour utiliser STEP-Up en mode simulé (aucune dépendance).
# Usage : powershell -ExecutionPolicy Bypass -File serve.ps1 [-Port 5173] [-Open]
param([int]$Port = 5173, [switch]$Open, [string]$Page = "")
# Racine absolue terminée par un séparateur : évite qu'un dossier voisin (ex. STEP-Up-local2) passe le contrôle StartsWith.
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='application/javascript; charset=utf-8';
            '.json'='application/json'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.ico'='image/x-icon';
            '.md'='text/plain; charset=utf-8'; '.txt'='text/plain; charset=utf-8'; '.sql'='text/plain; charset=utf-8';
            '.webp'='image/webp'; '.gif'='image/gif'; '.jpeg'='image/jpeg'; '.pdf'='application/pdf'; '.woff2'='font/woff2'; '.webmanifest'='application/manifest+json' }

# En-têtes de sécurité envoyés avec chaque réponse.
# 'unsafe-inline' reste nécessaire tant que les pages contiennent des <script> et des style="" en ligne.
$csp = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; " +
       "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; " +
       "img-src 'self' data: blob:; frame-src 'self' blob:; connect-src 'self' data: blob: http://localhost:8000 http://127.0.0.1:8000; object-src 'none'; " +
       "base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
$secHeaders = [ordered]@{
  'Content-Security-Policy' = $csp
  'X-Content-Type-Options'  = 'nosniff'
  'X-Frame-Options'         = 'SAMEORIGIN'
  'Referrer-Policy'         = 'no-referrer'
  'Permissions-Policy'      = 'camera=(), microphone=(), geolocation=(), payment=()'
  'Cache-Control'           = 'no-store'
}

# Fichiers internes jamais servis : dossiers/fichiers cachés (.claude, .git, .venv…), code et base du
# backend Django (db.sqlite3 contient les hachés des mots de passe), sorties d'analyse, scripts et sources.
function Test-Blocked([string]$rel) {
  if ($rel -match '(^|[\\/])\.') { return $true }
  if ($rel -match '^(backend|graphify-out|node_modules)([\\/]|$)') { return $true }
  return @('.ps1', '.cmd', '.bat', '.psm1', '.py', '.pyc', '.sqlite3', '.db', '.env', '.log', '.key', '.pem') -contains [IO.Path]::GetExtension($rel).ToLower()
}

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
  $req = $ctx.Request; $res = $ctx.Response
  try {
    foreach ($h in $secHeaders.GetEnumerator()) { $res.Headers.Set($h.Key, $h.Value) }
    $method = $req.HttpMethod
    if ($method -ne 'GET' -and $method -ne 'HEAD') {
      $res.StatusCode = 405; $res.Headers.Set('Allow', 'GET, HEAD')
    } else {
      $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
      if ($path -eq '') { $path = 'index.html' }
      # Lien public d'un CV : /cv/<slug> sert la page cv.html (le slug est lu côté navigateur)
      if ($path -match '^cv/[a-z0-9-]+/?$') { $path = 'cv.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $path))
      $inside = $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)
      if ($inside -and -not (Test-Blocked $file.Substring($root.Length)) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $ext = [IO.Path]::GetExtension($file).ToLower()
        $res.ContentType = $(if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' })
        $res.ContentLength64 = $bytes.Length
        if ($method -eq 'GET') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else { $res.StatusCode = 404 }
    }
  } catch { try { $res.StatusCode = 500 } catch { } }
  try { $res.Close() } catch { }
}
