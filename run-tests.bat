@echo off
cd /d C:\codered-platform\backend
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -m pytest tests\test_analyzer.py -v > C:\codered-platform\test-results.log 2>&1
echo Exit code: %errorlevel% >> C:\codered-platform\test-results.log
