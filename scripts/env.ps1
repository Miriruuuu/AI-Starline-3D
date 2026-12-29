$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$tools = 'D:/SOLO/AI-Mage/build/tools'
$env:Path="$tools/cmake-4.4.4-windows-x86_64/bin;$tools/llvm-mingw-20261104-ucrt-x86_64/bin;$env:Path"
function Invoke-Checked { & $args[0] @($args[1..($args.Count-1)]); if($LASTEXITCODE){throw "$args failed"} }
