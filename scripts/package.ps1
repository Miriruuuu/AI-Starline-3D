param([string]$BuildDir='build',[string]$Name='STARLINE',[string]$WebDir='web/dist',[switch]$Seeker)
. "$PSScriptRoot/env.ps1"
$dest="release/$Name"
if(Test-Path $dest){throw "Choose another -Name to preserve existing replays."}
New-Item -ItemType Directory "$dest/replays","$dest/licenses" | Out-Null
Copy-Item "$BuildDir/starline_host.exe","$BuildDir/starline_arena.exe","$BuildDir/reference_bot.exe","start.bat","PLAY.md" $dest
Copy-Item -Recurse assets $dest
Copy-Item -Recurse $WebDir "$dest/www"
Copy-Item third_party/LICENSE* "$dest/licenses"
foreach($pkg in 'three','vue'){Copy-Item "web/node_modules/$pkg/LICENSE" "$dest/licenses/$pkg.txt"}
Invoke-Checked "./$BuildDir/starline_arena.exe" --bot "./$BuildDir/reference_bot.exe" --save "$dest/replays/reference.slr" --quiet
Invoke-Checked "./$BuildDir/starline_arena.exe" --verify "$dest/replays/reference.slr"
if ($Seeker) {
  $record="$dest/replays/arsenal-arc-v2.slr"
  Invoke-Checked "./$BuildDir/starline_arena.exe" --rules 2 --track arc --mode battle --save $record --quiet
  Invoke-Checked "./$BuildDir/starline_arena.exe" --verify $record
}
Compress-Archive -Path $dest -DestinationPath "$dest.zip" -Force
