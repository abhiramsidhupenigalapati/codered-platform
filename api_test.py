import urllib.request
import json

results = []

# Test root endpoint
try:
    with urllib.request.urlopen('http://localhost:8000/', timeout=5) as r:
        data = json.loads(r.read())
        results.append('[OK] Root: ' + data['message'])
except Exception as e:
    results.append('[FAIL] Root: ' + str(e))

# Test projects list
try:
    with urllib.request.urlopen('http://localhost:8000/api/projects', timeout=5) as r:
        data = json.loads(r.read())
        results.append('[OK] Projects list returned ' + str(len(data)) + ' item(s)')
except Exception as e:
    results.append('[FAIL] Projects list: ' + str(e))

for r in results:
    print(r)
print('API test complete.')
