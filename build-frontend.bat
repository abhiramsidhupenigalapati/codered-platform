@echo off
cd /d C:\codered-platform\frontend
C:\msys64\ucrt64\bin\npm.cmd run build > C:\codered-platform\build.log 2>&1
echo Exit: %errorlevel% >> C:\codered-platform\build.log
