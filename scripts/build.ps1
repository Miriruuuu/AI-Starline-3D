param([string]$BuildDir='build')
. "$PSScriptRoot/env.ps1"
Invoke-Checked cmake -S . -B $BuildDir -G 'MinGW Makefiles' -DCMAKE_C_COMPILER=clang -DCMAKE_CXX_COMPILER=clang++ -DCMAKE_BUILD_TYPE=Release
Invoke-Checked cmake --build $BuildDir -j6
Invoke-Checked ctest --test-dir $BuildDir --output-on-failure
Push-Location web
try {
 Invoke-Checked npm.cmd ci --prefer-offline --no-audit
 Invoke-Checked npm.cmd run build
} finally { Pop-Location }
