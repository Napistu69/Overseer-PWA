#!/usr/bin/env python3
"""Fail the build when a published search result does not resolve to a page."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
INDEX = PUBLIC / "compendium-index.json"


def page_for(url):
    rel = url.strip("/")
    if not rel:
        return PUBLIC / "index.html"
    return PUBLIC / rel / "index.html"


def main():
    if not INDEX.exists():
        print("  Search links: no public/compendium-index.json")
        return 1
    data = json.loads(INDEX.read_text(encoding="utf-8"))
    files = data.get("files") or []
    dead = []
    for entry in files:
        url = entry.get("url") or ""
        if not url or not page_for(url).exists():
            dead.append((entry.get("path", ""), url or "(missing url)"))
    if dead:
        print(f"  Search links: {len(dead)} do not resolve")
        for path, url in dead:
            print(f"    {path} -> {url}")
        return 1
    print(f"  Search links: {len(files)} urls resolve to a built page")
    return 0


if __name__ == "__main__":
    sys.exit(main())
