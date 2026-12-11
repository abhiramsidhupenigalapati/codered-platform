@echo off
title CODERED'26 Backend
cd /d %~dp0backend
echo Starting CODERED'26 Backend on http://localhost:8001
echo Swagger UI: http://localhost:8001/docs
echo.
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
pause
