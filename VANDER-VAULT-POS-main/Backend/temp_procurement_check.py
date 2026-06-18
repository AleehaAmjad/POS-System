import urllib.request
from urllib.error import HTTPError, URLError

for path in ['api/procurement/vendors/', 'api/procurement/purchase-orders/']:
    url = f'http://127.0.0.1:8000/{path}'
    try:
        with urllib.request.urlopen(url) as resp:
            print(path, resp.status, resp.headers.get_content_type())
            data = resp.read(200)
            print(data.decode('utf-8', errors='replace'))
    except HTTPError as e:
        print(path, 'HTTP', e.code, e.reason)
        print(e.read().decode('utf-8', errors='replace'))
    except URLError as e:
        print(path, 'URL error', e.reason)
