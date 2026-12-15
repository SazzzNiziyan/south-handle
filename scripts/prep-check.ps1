# Preparation check: report credential presence (never value), GLB inventory, registry counts.
$ErrorActionPreference = 'SilentlyContinue'
New-Item -ItemType Directory -Force '.sketchfab-staging' | Out-Null
$lines = @()
$envPath = '.env.local'
$lines += ".env.local exists=$(Test-Path $envPath)"
if (Test-Path $envPath) {
  $hasApi = $false
  $hasAccess = $false
  foreach ($line in (Get-Content $envPath)) {
    if ($line -match '^\s*(export\s+)?SKETCHFAB_API_TOKEN\s*=\s*(.+)$') {
      $v = $matches[2].Trim().Trim('"').Trim("'")
      if ($v.Length -gt 0) { $hasApi = $true }
    }
    if ($line -match '^\s*(export\s+)?SKETCHFAB_ACCESS_TOKEN\s*=\s*(.+)$') {
      $v = $matches[2].Trim().Trim('"').Trim("'")
      if ($v.Length -gt 0) { $hasAccess = $true }
    }
  }
  $lines += "SKETCHFAB_API_TOKEN configured=$hasApi"
  $lines += "SKETCHFAB_ACCESS_TOKEN configured=$hasAccess"
}
$lines += ".vscode/mcp.json exists=$(Test-Path '.vscode/mcp.json')"
$glbs = @()
if (Test-Path 'public/models/sketchfab') {
  $glbs = Get-ChildItem -Recurse -File 'public/models/sketchfab' -Filter '*.glb'
}
$total = ($glbs | Measure-Object -Property Length -Sum).Sum
if ($null -eq $total) { $total = 0 }
$lines += "GLB count=$($glbs.Count)"
$lines += "GLB total bytes=$total"
$lines += 'GLB files:'
foreach ($f in ($glbs | Sort-Object FullName)) {
  $rel = $f.FullName.Replace((Get-Location).Path + '\public\models\sketchfab\', '')
  $lines += "  $rel $($f.Length)"
}
$regPath = 'src/data/sketchfabAssets.ts'
if (Test-Path $regPath) {
  $text = Get-Content $regPath -Raw
  $mon = ([regex]::Matches($text, "key:\s*'monument:")).Count
  $ani = ([regex]::Matches($text, "key:\s*'animal:")).Count
  $pla = ([regex]::Matches($text, "key:\s*'plant:")).Count
  $lines += "Registry monuments=$mon animals=$ani plants=$pla total=$($mon+$ani+$pla)"
}
$lines += '--- git status --short ---'
$lines += (git status --short)
$lines += 'DONE'
$lines | Out-File '.sketchfab-staging/prep-check.txt' -Encoding utf8
Write-Output 'written'
