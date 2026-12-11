@echo off
echo Testing backend API...
C:\Users\Admin\AppData\Local\Programs\Python\Python313\python.exe -c "
import urllib.request, json

# Test root
try:
    with urllib.request.urlopen('http://localhost:8000/', timeout=5) as r:
        data = json.loads(r.read())
        print('[OK] Root:', data['message'])
except Exception as e:
    print('[FAIL] Root:', e)

# Test projects list
try:
    with urllib.request.urlopen('http://localhost:8000/api/projects', timeout=5) as r:
        data = json.loads(r.read())
        print('[OK] Projects list:', type(data).__name__, 'with', len(data), 'items')
except Exception as e:
    print('[FAIL] Projects list:', e)

print('API test done.')
" > C:\codered-platform\api-test.log 2>&1
cmd /c "type C:\codered-platform\api-test.log"
