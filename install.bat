@echo off
title CODERED'26 Setup
echo ============================================
echo   CODERED'26 - Setup
echo ============================================
echo.

echo [1/3] Installing Python packages...
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pip install fastapi "uvicorn[standard]" python-multipart "sqlalchemy[asyncio]" greenlet aiosqlite pydantic pydantic-settings networkx python-dotenv pytest pytest-asyncio httpx
echo.

echo [2/3] Installing Node packages...
cd /d %~dp0frontend
C:\msys64\ucrt64\bin\npm.cmd install
echo.

echo [3/3] Running backend tests...
cd /d %~dp0backend
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pytest tests\test_analyzer.py -v
echo.

echo ============================================
echo   Setup complete!
echo   Run start-backend.bat and start-frontend.bat
echo ============================================
pause
