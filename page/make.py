"""Build the one-file page:  python3 page/make.py public/index.html
Runs every exercise with Verilator first, so the page only ever shows real results."""
import base64, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
EX = HERE.parent / 'exercises'
r = lambda f: (HERE / f).read_text()

def run(path, tag):
    out = EX / 'build' / tag
    out.parent.mkdir(exist_ok=True)
    subprocess.run(['verilator', '--binary', '--quiet', '--top-module', 'tb', '--Mdir', str(out), str(path)], check=True, capture_output=True)
    text = subprocess.run([str(out / 'Vtb')], check=True, capture_output=True, text=True).stdout
    return '\n'.join(l for l in text.splitlines() if not l.startswith('- '))

def exercise(src):
    fix, e = src.parent / 'solutions' / src.name, {'src': src.read_text(), 'out': run(src, src.stem)}
    if fix.exists():
        e |= {'fix': fix.read_text(), 'ok': run(fix, src.stem + '_fixed')}
        assert 'FAIL' in e['out'] and e['ok'].strip() == 'PASS', f'{src.stem}: broken must FAIL and fixed must PASS'
    return src.stem, e

with ThreadPoolExecutor(3) as pool:
    sv = dict(pool.map(exercise, sorted(EX.glob('*/*.sv'))))
print('exercises:', ', '.join(sv))

font = base64.b64encode((HERE / 'noto-sans-mono-latin-wght-normal.woff2').read_bytes()).decode()
data = json.dumps(sv).replace('</', '<\\/')
html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AMBA lab: the learning curve</title>
<script>(()=>{{let t;try{{t=localStorage.getItem("amba-theme")}}catch(e){{}}document.documentElement.dataset.theme=t=="dark"?"dark":"light"}})()</script>
<style>@font-face{{font-family:"Noto Sans Mono";font-weight:400 800;src:url(data:font/woff2;base64,{font}) format("woff2")}}
{r('style.css')}</style></head><body>
{r('body.html')}
<script>
const SV={data};
{r('app.js')}
{r('lessons.js')}</script></body></html>'''
Path(sys.argv[1]).write_text(html)
print(len(html), 'bytes')
