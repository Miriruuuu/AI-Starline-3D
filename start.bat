@echo off
setlocal
cd /d "%~dp0"
set "EXE=starline_host.exe"
if not exist "%EXE%" set "EXE=build\starline_host.exe"
if not exist "%EXE%" (
 echo Run scripts\build.ps1 first.
 pause
 exit /b 1
)
"%EXE%" 5210 --open
if errorlevel 1 (
 echo Check port 5210 and track files.
 pause
)
