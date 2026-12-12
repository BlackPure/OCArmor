@echo off
cd /d "%~dp0\.."
wscript.exe //B //NoLogo "%~dp0\..\scripts\win\start-proxy-hidden.vbs"
node bin\ocarmor.mjs divert status
pause
