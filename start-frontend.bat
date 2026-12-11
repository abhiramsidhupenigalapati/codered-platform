@echo off
title CODERED'26 Frontend
cd /d %~dp0frontend
echo Starting CODERED'26 Frontend on http://localhost:5173
echo.
C:\msys64\ucrt64\bin\npm.cmd run dev
pause
