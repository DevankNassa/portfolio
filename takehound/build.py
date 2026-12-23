#!/usr/bin/env python3
"""Fills in the videos and writes b/index.html as a copy of index.html.

Edit index.html, never b/index.html, then run: python3 takehound/build.py
The two pages differ only in the video, their own address, and the page code (A or B)
that the join buttons fill in on the form.
"""
import re
from pathlib import Path

# YouTube video ids: the part after watch?v= or youtu.be/. Empty shows a marked placeholder.
VIDEOS = {
    "/takehound/": "",
    "/takehound/b/": "",
}

HERE = Path(__file__).parent
MARKED = re.compile(r"(<!-- video -->\n).*?( *<!-- /video -->)", re.S)
CODE = "entry.1604462732="
ADDRESS = "https://www.devank.dev/takehound/"


def video(path):
    vid = VIDEOS[path]
    if not vid:
        return f'<span class="todo">Placeholder: YouTube video for {path}</span>'
    if not re.fullmatch(r"[\w-]{11}", vid):
        raise SystemExit(f"{path}: {vid!r} is not a YouTube video id")
    return (
        f'<iframe src="https://www.youtube-nocookie.com/embed/{vid}?rel=0" title="TakeHound concept video" '
        'referrerpolicy="strict-origin-when-cross-origin" '
        'allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
    )


def fill(html, path):
    html, n = MARKED.subn(lambda m: f"{m[1]}{' ' * 24}{video(path)}\n{m[2]}", html)
    if n != 1:
        raise SystemExit("index.html needs exactly one <!-- video --> block")
    return html


main = fill((HERE / "index.html").read_text(), "/takehound/")
(HERE / "index.html").write_text(main)

second = fill(main, "/takehound/b/")
for old in (f'rel="canonical" href="{ADDRESS}"', f'property="og:url" content="{ADDRESS}"'):
    if second.count(old) != 1:
        raise SystemExit(f"index.html needs exactly one {old}")
    second = second.replace(old, old[:-1] + 'b/"')
if second.count(CODE + 'A"') != 2:
    raise SystemExit("index.html needs two join buttons with page code A")
second = second.replace(CODE + 'A"', CODE + 'B"')
(HERE / "b").mkdir(exist_ok=True)
(HERE / "b" / "index.html").write_text(second)
