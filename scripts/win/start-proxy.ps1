# Start OCArmor local proxy on 127.0.0.1:<port>
param([int]$Port = 0)
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$cli = Join-Path $root "bin\ocarmor.mjs"
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = "D:\Programmki\nodejs\node.exe" }
$argsList = @($cli, "divert", "run")
if ($Port -gt 0) { $argsList += "--port=$Port" }
& $node @argsList
