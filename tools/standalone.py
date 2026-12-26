"""Build a single, offline WebGL book with no network or origin dependency."""
import base64
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
TYPES = {'.mp3':'audio/mpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.svg':'image/svg+xml'}

def read(name):
    return (ROOT / name).read_text(encoding='utf-8-sig')

def uri(path):
    return 'data:' + TYPES[path.suffix] + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def build():
    html = read('index.html')
    css = read('style.css')
    assets = {}
    for path in sorted((ROOT / 'assets').iterdir()):
        key = 'assets/' + path.name
        if path.suffix == '.woff2':
            css = css.replace(key, uri(path))
        elif path.suffix == '.svg':
            html = html.replace(key, uri(path))
        elif path.suffix in ('.mp3', '.webp'):
            assets[key] = uri(path)
    notices = ['LICENSE','vendor/THREE-LICENSE.txt','assets/OFL-NotoSerifSC.txt','assets/OFL-MaShanZheng.txt']
    credits = '\n'.join(read(n) for n in notices)
    html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    html = re.sub(r'<link rel="preload"[^>]*>', '', html)
    html = html.replace('</head>', '<script type="text/plain" id="licenses">'+credits+'</script></head>')
    html = html.replace('<body data-act="0">', '<body data-act="0"><script>window.JINGWEI_MEDIA='+json.dumps(assets,separators=(',',':'))+';</script>')

    def inline(match):
        source = read(match.group(1)).replace('</script', r'<\/script')
        return '<script>\n'+source+'\n</script>'
    return re.sub(r'<script src="([^"]+)"></script>',inline,html)

if __name__ == '__main__':
    target = Path(sys.argv[1] if len(sys.argv)>1 else 'jingwei-offline.html')
    html = build()
    if '<script src=' in html or '<link rel="stylesheet"' in html:
        raise RuntimeError('unresolved dependencies')
    target.write_text(html, encoding='utf-8')
    print(target.name, target.stat().st_size)
