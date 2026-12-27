"""Serve only archived game files on loopback. Requires Git and Python 3.9+."""
from pathlib import Path
import http.server, json, subprocess, tempfile, zipfile, shutil
root = Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as temp:
    web = Path(temp)
    shutil.copy(root/'History.html', web/'index.html')
    rows = json.loads((root/'docs/snapshots.json').read_text(encoding='utf8'))
    for row in rows[1:]:
        tag = row['tag']
        if not tag.isascii() or not tag.replace('-', '').isalnum():
            raise ValueError(tag)
        archive = web.parent/(web.name+'.zip')
        try:
            subprocess.run(['git','archive','--format=zip','-o',str(archive),row['commit']+':game'],cwd=root,check=True)
            with zipfile.ZipFile(archive) as z:
                z.extractall(web/tag)
        finally:
            archive.unlink(missing_ok=True)
    from functools import partial
    handler = partial(http.server.SimpleHTTPRequestHandler,directory=temp)
    with http.server.ThreadingHTTPServer(('127.0.0.1',8765),handler) as server:
        print('http://127.0.0.1:8765/   Ctrl+C to stop',flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
