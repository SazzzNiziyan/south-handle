# Locate blender.exe across likely install locations (read-only).
$ErrorActionPreference = 'SilentlyContinue'
$out = '.sketchfab-staging\find-blender.txt'
$lines = @()
$roots = @(
  'C:\Program Files\Blender Foundation',
  'C:\Program Files (x86)\Blender Foundation',
  (Join-Path $env:LOCALAPPDATA 'Programs'),
  'C:\SteamLibrary\steamapps\common\Blender',
  'C:\Program Files\Steam\steamapps\common\Blender'
)
foreach ($r in $roots) {
  $lines += "ROOT $r exists=$(Test-Path $r)"
  if (Test-Path $r) {
    $found = Get-ChildItem -Path $r -Filter blender.exe -Recurse -Depth 4 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
    if ($found) { $lines += $found } else { $lines += '  (no blender.exe within depth 4)' }
  }
}
$lines += 'DONE'
$lines | Out-File $out -Encoding utf8
Write-Output 'written'
