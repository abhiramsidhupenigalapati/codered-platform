@echo off
echo === Installing Python packages ===
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pip install fastapi "uvicorn[standard]" python-multipart sqlalchemy aiosqlite pydantic pydantic-settings networkx python-dotenv pytest pytest-asyncio httpx
echo === Python install done ===

echo === Installing npm packages ===
cd /d C:\codered-platform\frontend
C:\msys64\ucrt64\bin\npm.cmd install
echo === npm install done ===

echo === Running backend tests ===
cd /d C:\codered-platform\backend
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pytest tests\test_analyzer.py -v
echo === Tests done ===
