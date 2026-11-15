"""Combine the editable slide fragments into a locally openable deck."""
from pathlib import Path
root = Path(__file__).resolve().parent
slides = sorted((root / 'slides').glob('*.html'))
if len(slides) != 8:
    raise SystemExit(f'Expected 8 slide fragments, found {len(slides)}')
body = '\n'.join(p.read_text(encoding='utf-8') for p in slides)
html = '''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>阅邻 · 预约借书试点方案</title><link rel="stylesheet" href="shared/deck.css"></head><body>
<main class="deck" aria-label="阅邻试点方案幻灯片">\n''' + body + '''\n</main>
<nav class="controls" aria-label="幻灯片翻页"><button id="previous" type="button">上一页</button><output id="counter" aria-live="polite"></output><button id="next" type="button">下一页</button></nav>
<script src="shared/deck.js"></script></body></html>\n'''
(root / 'index.html').write_text(html, encoding='utf-8')
