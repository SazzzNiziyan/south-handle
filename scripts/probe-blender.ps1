# Read-only environment probe: Blender + Blender MCP availability (§7 inspection).
# Writes results to .sketchfab-staging/inspect-blender.txt. Safe to re-run.
$ErrorActionPreference = 'SilentlyContinue'
$lines = @()
$lines += '=== blender exe (PATH) ==='
$c = Get-Command blender -ErrorAction SilentlyContinue
if ($c) { $lines += $c.Source } else { $lines += '(not on PATH)' }
$lines += '=== C:\Program Files\Blender Foundation ==='
$bf = 'C:\Program Files\Blender Foundation'
if (Test-Path $bf) { $lines += (Get-ChildItem $bf -Name) } else { $lines += '(absent)' }
$lines += '=== %LOCALAPPDATA%\Programs (blender*) ==='
$pu = Join-Path $env:LOCALAPPDATA 'Programs'
if (Test-Path $pu) { $lines += (Get-ChildItem $pu -Name | Where-Object { $_ -match 'blender' }) }
$lines += '=== scoop apps (blender*) ==='
$sku = Join-Path $env:USERPROFILE 'scoop\apps'
if (Test-Path $sku) { $lines += (Get-ChildItem $sku -Name | Where-Object { $_ -match 'blender' }) }
$lines += '=== listening ports 9876/8000 ==='
$lines += ((netstat -ano | Select-String '9876|8000').Line)
$lines += '=== MCP client configs ==='
$paths = @(
  '.vscode/mcp.json',
  '.mcp.json',
  (Join-Path $env:APPDATA 'Claude\claude_desktop_config.json'),
  (Join-Path $env:USERPROFILE '.cursor\mcp.json'),
  (Join-Path $env:USERPROFILE '.config\claude\claude_desktop_config.json')
)
foreach ($p in $paths) { $lines += ($p + ' => ' + (Test-Path $p)) }
$lines += '=== python ==='
$lines += ((python --version) 2>&1)
$lines += ((py --version) 2>&1)
$lines += '=== blender_mcp-v1.0.3 tree (depth 2) ==='
$root = (Get-Location).Path
$lines += (Get-ChildItem -Recurse -Depth 2 'blender_mcp-v1.0.3' | ForEach-Object { $_.FullName.Replace($root + '\', '') })
$lines += 'DONE'
New-Item -ItemType Directory -Force '.sketchfab-staging' | Out-Null
$lines | Out-File '.sketchfab-staging/inspect-blender.txt' -Encoding utf8
Write-Output 'written'
