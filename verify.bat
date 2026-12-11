@echo off
cd /d C:\codered-platform
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe verify-backend.py > C:\codered-platform\verify.log 2>&1
echo Exit: %errorlevel% >> C:\codered-platform\verify.log
