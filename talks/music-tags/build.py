#!/usr/bin/env python3
"""Builds index.html (the talk's slides as one static page) from src/.

src/ is a copy of the slide deck's files: deck.json (order, title, fonts),
deck.css and one slides/<id>.html per slide. Edit those, then run
`python3 talks/music-tags/build.py` and commit both src/ and index.html.
Images: /_blob/<id> URLs from the deck are mapped to files in img/ below.
"""
import html
import json
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "src"
BLOBS = {
    "fe819e4661d1d23d3fc74b809c6c07f3": "img/mix.png",
    "72cd5c98e56b4fb6e474716d741044f3": "img/qr-github.png",
    "cc3cf5e8e537a1357e00667683aafc18": "img/qr-appstore.png",
    "1f11dbf9a8e6ea4bd4d0c4271f4ad115": "img/app-icon.png",
    "6527b2fc4e5ee1d1967f1c1df52a8f96": "img/mix-demo.webp",
}

deck = json.loads((SRC / "deck.json").read_text())
css = (SRC / "deck.css").read_text()
fonts = "".join(
    f'<link rel="stylesheet" href="{html.escape(f["href"])}">\n'
    for f in deck["faces"].values() if "href" in f
)

slides = []
for n, slide_id in enumerate(deck["order"], 1):
    s = (SRC / "slides" / f"{slide_id}.html").read_text().strip()
    s = re.sub(r"/_blob/([0-9a-f]{32})", lambda m: BLOBS[m.group(1)], s)
    s = s.replace(
        "<section ",
        f'<section aria-roledescription="slide" aria-label="Slide {n} of {len(deck["order"])}" ',
        1,
    )
    slides.append(s)

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(deck["title"])} · Devank Nassa</title>
<meta name="description" content="Slides for a PyDelhi lightning talk: labels inside your music files, added by yt-dlp, synced with Syncthing and turned into playlists with set logic.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{fonts}<style>
{css}
html,body{{margin:0;height:100%;background:#1F1B16;overflow:hidden;touch-action:pinch-zoom;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;}}
#stage{{cursor:pointer;}}
#stage{{position:absolute;top:50%;left:50%;width:1920px;height:1080px;transform-origin:center center;}}
#stage section{{position:absolute;inset:0;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden;display:none;}}
#stage section.on{{display:flex;}}
#stage aside{{display:none;}}
#help{{position:fixed;bottom:12px;right:16px;font:14px Verdana,sans-serif;color:#D9CFBE;opacity:.8;}}
@media print{{html,body{{overflow:visible;background:none;}}#stage{{position:static;transform:none!important;}}#stage section{{display:flex;position:relative;page-break-after:always;}}#help{{display:none;}}.fragment{{opacity:1!important;}}#stage *{{animation:none!important;}}@page{{size:1920px 1080px;margin:0;}}}}
</style>
</head>
<body>
<main id="stage">
{chr(10).join(slides)}
</main>
<p id="help">Tap, swipe or use arrow keys · F for full screen · <span id="count"></span></p>
<div id="live" aria-live="polite" style="position:absolute;left:-9999px"></div>
<script>
const slides=[...document.querySelectorAll('#stage section')];
const stage=document.getElementById('stage');
let i=Math.min(Math.max(parseInt(location.hash.slice(1))||1,1),slides.length)-1;
function fit(){{const k=Math.min(innerWidth/1920,innerHeight/1080);stage.style.transform=`translate(-50%,-50%) scale(${{k}})`;}}
function show(n){{i=Math.min(Math.max(n,0),slides.length-1);slides.forEach((s,j)=>s.classList.toggle('on',j===i));
slides[i].querySelectorAll('img[src$=".webp"]').forEach(im=>{{const u=im.getAttribute('src');im.src='';im.src=u;}});
document.getElementById('count').textContent=`${{i+1}} / ${{slides.length}}`;
document.getElementById('live').textContent=slides[i].getAttribute('aria-label');history.replaceState(null,'','#'+(i+1));}}
function frags(n){{return [...slides[n].querySelectorAll('.fragment')];}}
function next(){{const h=frags(i).filter(f=>!f.classList.contains('visible'));if(h.length)h[0].classList.add('visible');else if(i<slides.length-1){{show(i+1);frags(i).forEach(f=>f.classList.remove('visible'));}}}}
function prev(){{const v=frags(i).filter(f=>f.classList.contains('visible'));if(v.length)v[v.length-1].classList.remove('visible');else if(i>0){{show(i-1);frags(i).forEach(f=>f.classList.add('visible'));}}}}
addEventListener('keydown',e=>{{if(['ArrowRight','PageDown',' ','ArrowDown'].includes(e.key)){{e.preventDefault();next();}}
else if(['ArrowLeft','PageUp','ArrowUp'].includes(e.key)){{e.preventDefault();prev();}}
else if(e.key==='Home')show(0);else if(e.key==='End')show(slides.length-1);
else if(e.key==='f'||e.key==='F'){{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();}}}});
let sx=null,sy=null;
addEventListener('pointerdown',e=>{{sx=e.clientX;sy=e.clientY;}});
addEventListener('pointercancel',()=>{{sx=null;}});
addEventListener('pointerup',e=>{{if(sx===null||e.target.closest('a'))return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;
if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){{dx<0?next():prev();return;}}
if(Math.abs(dx)<15&&Math.abs(dy)<15)(e.clientX<innerWidth/3?prev:next)();}});
addEventListener('resize',fit);addEventListener('hashchange',()=>show((parseInt(location.hash.slice(1))||1)-1));
fit();show(i);
</script>
</body>
</html>
"""
(HERE / "index.html").write_text(page)
print(f"Wrote {HERE / 'index.html'} ({len(slides)} slides)")
