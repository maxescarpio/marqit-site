#!/usr/bin/env python3
"""Fail if any page shows raw code as visible text (broken tags or attributes).

Example of what this catches: a missing opening tag that made
  Shoulders Display',sans-serif; font-weight:700; ...">Achievements
appear on screen in the profile popup.

Run before every push:  python3 scripts/check-html.py
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {"launch-hold", "node_modules", ".git"}
# Internal pages that show code samples on purpose.
SKIP_FILES = {"install.html", "widget-demo.html"}
# Visible text must never contain these.
BAD = [
    re.compile(r'">'),
    re.compile(r"'>"),
    re.compile(r"\bstyle\s*="),
    re.compile(r"\b(?:font-family|font-weight|font-size|margin|padding|border|display)\s*:\s*[^;\n]+;"),
    re.compile(r"\bclass\s*=\s*[\"']"),
]


class Finder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.problems = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "textarea", "title", "noscript", "template"):
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style", "textarea", "title", "noscript", "template") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if self.skip:
            return
        text = data.strip()
        if not text:
            return
        for rx in BAD:
            if rx.search(text):
                line = self.getpos()[0]
                self.problems.append((line, text[:90].replace("\n", " ")))
                return


def main():
    bad = 0
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts) or path.name in SKIP_FILES:
            continue
        f = Finder()
        try:
            f.feed(path.read_text(encoding="utf-8", errors="replace"))
        except Exception as exc:  # malformed beyond parsing
            print(f"{path.relative_to(ROOT)}: could not parse ({exc})")
            bad += 1
            continue
        raw = path.read_text(encoding="utf-8", errors="replace")
        raw_nc = re.sub(r"<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>", "", raw, flags=re.S)
        for tag in ("div", "details", "section", "main", "footer", "header", "nav"):
            o = len(re.findall(r"<%s\b" % tag, raw_nc))
            c = len(re.findall(r"</%s>" % tag, raw_nc))
            if o != c:
                print(f"{path.relative_to(ROOT)}: <{tag}> opens {o} but closes {c} (a missing or extra tag shifts the whole page)")
                bad += 1
        for line, text in f.problems:
            print(f"{path.relative_to(ROOT)}:{line}: raw code shows as text: {text}")
            bad += 1
    if bad:
        print(f"\n{bad} problem(s). Fix them before pushing.")
        sys.exit(1)
    print("OK: no raw code showing as page text.")


if __name__ == "__main__":
    main()
