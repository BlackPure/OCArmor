@echo off
cd /d "%~dp0\.."
node bin\ocarmor.mjs verify
pause
