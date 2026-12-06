#!/usr/bin/env python3
"""Fail the build if a daily passage is not a verbatim Compendium thread quote.

Each entry in data/daily_snippets.json must be an exact substring of exactly
one published thread (not a section index), and its thread_url / thread_title /
part must name that same file. Also rejects fundraising wording on the new
homepage surfaces. The archive's own sentences are not rewritten to satisfy
the wording rule — they have to match the thread byte for byte.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
SNIPPETS = ROOT / "data" / "daily_snippets.json"

PART_LABEL = {
    "part1": "Part I",
    "part2": "Part II",
    "part3": "Part III",
    "part4": "Part IV",
    "part5": "Part V",
    "part6": "Part VI",
    "part7": "Part VII",
    "part8": "Part VIII",
    "part9": "Part IX",
}

# Fundraising wording is banned on the new surfaces, including comments.
BANNED = re.compile(r"\b(?:donations?|donate|tips)\b", re.IGNORECASE)
BANNED_PATHS = [
    ROOT / "data" / "homepage.toml",
    ROOT / "data" / "tools.toml",
    ROOT / "data" / "wallets.toml",
    ROOT / "data" / "daily_snippets.json",
    ROOT / "content" / "voices",
    ROOT / "themes" / "Compendium" / "layouts" / "index.html",
    ROOT / "themes" / "Compendium" / "layouts" / "partials" / "published-bots.html",
    ROOT / "themes" / "Compendium" / "layouts" / "partials" / "tribe-tools.html",
    ROOT / "themes" / "Compendium" / "layouts" / "partials" / "shared-value.html",
    ROOT / "themes" / "Compendium" / "layouts" / "partials" / "feature-document.html",
    ROOT / "content" / "bot-templates",
    ROOT / "content" / "open-source-software",
    ROOT / "content" / "sharing-is-caring",
    ROOT / "static" / "css" / "village-sections.css",
    ROOT / "themes" / "Compendium" / "layouts" / "voices",
    ROOT / "themes" / "Compendium" / "layouts" / "_default" / "baseof.html",
    ROOT / "themes" / "Compendium" / "layouts" / "partials" / "audio-dock.html",
    ROOT / "static" / "js" / "daily-snippet.js",
    ROOT / "static" / "js" / "archive-insights.js",
    ROOT / "static" / "js" / "voices.js",
    ROOT / "static" / "js" / "voices-sanitize.js",
    ROOT / "static" / "js" / "shared-value.js",
    ROOT / "workers" / "tribe-voices",
]


def frontmatter_title(text: str) -> str:
    if not text.startswith("---"):
        return ""
    end = text.find("---", 3)
    if end == -1:
        return ""
    for line in text[3:end].splitlines():
        if line.startswith("title:"):
            val = line.split(":", 1)[1].strip()
            if len(val) >= 2 and val[0] == val[-1] and val[0] in "\"'":
                val = val[1:-1]
            return val
    return ""


def hugo_thread_url(path: Path) -> str:
    stem = path.stem.replace("'", "").replace("’", "").lower()
    return f"/{path.parent.name}/{stem}/"


def iter_files(path: Path):
    if path.is_file():
        yield path
        return
    if not path.exists():
        return
    for child in sorted(path.rglob("*")):
        if child.is_file() and child.suffix.lower() in {".md", ".html", ".js", ".toml", ".json", ".sql", ".css"}:
            yield child


def main() -> int:
    failures = []
    if not SNIPPETS.is_file():
        print("  daily snippets: missing data/daily_snippets.json")
        return 1

    entries = json.loads(SNIPPETS.read_text(encoding="utf-8"))
    if not isinstance(entries, list) or not 14 <= len(entries) <= 21:
        failures.append(f"expected 14–21 passages, found {len(entries) if isinstance(entries, list) else 'non-list'}")

    threads = [p for p in CONTENT.rglob("*.md") if p.name != "_index.md"]
    seen_ids = set()
    for entry in entries if isinstance(entries, list) else []:
        sid = entry.get("id")
        quote = entry.get("quote")
        if not sid or sid in seen_ids:
            failures.append(f"duplicate or empty id: {sid!r}")
        seen_ids.add(sid)
        if not isinstance(quote, str) or len(quote) < 80:
            failures.append(f"{sid}: quote missing or too short")
            continue
        hits = [p for p in threads if quote in p.read_text(encoding="utf-8")]
        if len(hits) != 1:
            failures.append(f"{sid}: quote matched {len(hits)} thread files, expected 1")
            continue
        src = hits[0]
        text = src.read_text(encoding="utf-8")
        title = frontmatter_title(text)
        url = hugo_thread_url(src)
        if entry.get("thread_url") != url:
            failures.append(f"{sid}: thread_url {entry.get('thread_url')!r} != {url}")
        if entry.get("thread_title") != title:
            failures.append(f"{sid}: thread_title does not match frontmatter")
        expected_part = PART_LABEL.get(src.parent.name)
        if entry.get("part") != expected_part:
            failures.append(f"{sid}: part {entry.get('part')!r} != {expected_part}")
        for key in ("id", "quote", "thread_title", "thread_url", "part"):
            if key not in entry:
                failures.append(f"{sid}: missing {key}")

    for path in BANNED_PATHS:
        for child in iter_files(path):
            try:
                lines = child.read_text(encoding="utf-8").splitlines()
            except (UnicodeDecodeError, OSError):
                continue
            for lineno, line in enumerate(lines, 1):
                match = BANNED.search(line)
                if match:
                    rel = child.relative_to(ROOT)
                    failures.append(f"{rel}:{lineno} banned wording {match.group(0)!r}")

    if failures:
        print("  DAILY SNIPPETS / WORDING GATE FAILED")
        for item in failures:
            print(f"    {item}")
        return 1

    print(f"  Daily snippets: {len(entries)} verbatim passages, wording clean")
    return 0


if __name__ == "__main__":
    sys.exit(main())
