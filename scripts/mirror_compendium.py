#!/usr/bin/env python3
"""Mirror the authoritative Compendium into the site's content tree — dry run by default.

WHY. Three copies of the Compendium exist on this machine and only one is authoritative:

    C:\\TekTribe\\Overseer\\akashic_research\\Compendium   <- AUTHORITATIVE (corrected, indexed,
                                                              citation authority for AEFT)
    <repo>\\content\\                                <- the site mirror (what the site renders)
    C:\\TekTribe\\Chronicles\\Compendium            <- strata, superseded, NEVER a source
                                                       (still carries retired forms)

Hand-copying between them is what produced months of drift-back. This tool makes the
derivation a checked operation: it maps each site file to its corpus counterpart, diffs the
BODY (frontmatter is site-specific and never overwritten), and reports before it writes.

USAGE
    python scripts/mirror_compendium.py                    # dry run: report only
    python scripts/mirror_compendium.py --verbose          # + per-file first-difference detail
    python scripts/mirror_compendium.py --apply            # write the diffs (frontmatter kept)
    python scripts/mirror_compendium.py --corpus <path>    # override the authority root

RULES IT ENFORCES
  * Only the authority root is ever read. Chronicles/ is refused by name.
  * The site's frontmatter block is preserved verbatim; only the body is replaced.
  * A file with no corpus counterpart is reported, never guessed at.
  * Retired forms are counted on both sides, so a mirror cannot silently re-import them.
  * No writes without --apply; --apply prints every file it writes.
"""
from __future__ import annotations

import argparse
import difflib
import os
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
CONTENT = SITE / "content"
DEFAULT_CORPUS = Path(r"C:\TekTribe\Overseer\akashic_research\Compendium")
REFUSED = ("chronicles",)

FM = re.compile(r"\A---\s*\n.*?\n---\s*\n", re.S)
RETIRED = {
    "Overseer Æ": re.compile(r"Overseer\s+Æ"),
    "Petrol Goliath": re.compile(r"Petrol\s+Goliath"),
}
# Corpus families whose files are the counterpart of a site part/ directory. Used only when
# title matching is ambiguous; the mapping still has to be by identity, not by position.
SKIP_CORPUS = re.compile(r"(--Index\.md$|Master_Index\.md$|Unified_Part_I_Index\.md$)")


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def frontmatter(text: str) -> dict:
    m = FM.match(text)
    if not m:
        return {}
    out = {}
    for line in m.group(0).strip("-").strip().splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def body(text: str) -> str:
    return FM.sub("", text, count=1).strip()


# Corpus files open with a part/chapter scaffolding block the site deliberately does not carry
# (`# TekTribe Chronicles: Part III ~ Guardian, Avatar & Allies` + the chapter title). Copying it
# verbatim would inject that scaffolding into site bodies AND wreck any similarity measure: on
# short bodies those two lines alone dragged SequenceMatcher to 0.02–0.12 for six files that are
# in fact near-identical. Strip it before comparing or writing.
SCAFFOLD = re.compile(r"\A#\s*TekTribe Chronicles.*?\n+", re.S)
THREAD_LINE = re.compile(r"\A##\s+Thread\s+\d+:[^\n]*\n+")
CHAPTER_TITLE = re.compile(r"\A#{1,2}\s+(?P<t>[^\n]{3,120})\n+")


def strip_scaffold(b: str, title: str = "") -> str:
    b = SCAFFOLD.sub("", b).lstrip()
    b = THREAD_LINE.sub("", b).lstrip()
    m = CHAPTER_TITLE.match(b)
    if m:
        a, c = norm(m.group("t")), norm(title or "")
        if a and c and (a in c or c in a):
            b = b[m.end():]
    return b.strip()


def corpus_index(root: Path):
    by_title, by_stem = {}, {}
    for p in sorted(root.rglob("*.md")):
        if SKIP_CORPUS.search(p.name):
            continue
        t = norm(frontmatter(p.read_text(encoding="utf-8", errors="replace")).get("title", ""))
        if t:
            by_title.setdefault(t, p)
        by_stem.setdefault(norm(p.stem.split("--")[-1]), p)
    return by_title, by_stem


def match(site_file: Path, by_title, by_stem):
    meta = frontmatter(site_file.read_text(encoding="utf-8", errors="replace"))
    t = norm(meta.get("title", ""))
    if t and t in by_title:
        return by_title[t], "title"
    stem = norm(site_file.stem.replace("_index", ""))
    if stem in by_stem:
        return by_stem[stem], "stem"
    for k, p in by_title.items():          # containment, longest match wins
        if t and len(t) > 12 and (t in k or k in t):
            return p, "title~"
    for k, p in by_stem.items():
        if stem and len(stem) > 8 and (stem in k or k in stem):
            return p, "stem~"
    return None, ""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--corpus", default=str(DEFAULT_CORPUS))
    ap.add_argument("--apply", action="store_true", help="write body replacements (frontmatter kept)")
    ap.add_argument("--verbose", action="store_true")
    ap.add_argument("--only", default="", help="comma-separated site paths; apply only these")
    a = ap.parse_args()

    root = Path(a.corpus)
    if any(x in str(root).lower() for x in REFUSED):
        print(f"REFUSED: {root} is strata, never a mirror source.")
        return 2
    if not root.exists():
        print(f"corpus root not found: {root}")
        return 2

    by_title, by_stem = corpus_index(root)
    site_files = sorted(p for p in CONTENT.rglob("*.md"))
    print(f"authority : {root}")
    print(f"site      : {CONTENT} ({len(site_files)} files)\n")

    identical, differ, unmapped = [], [], []
    retired_site = retired_corpus = 0
    rows = []
    for sf in site_files:
        cp, how = match(sf, by_title, by_stem)
        rel = sf.relative_to(CONTENT).as_posix()
        site_text = sf.read_text(encoding="utf-8", errors="replace")
        for rx in RETIRED.values():
            retired_site += len(rx.findall(site_text))
        if cp is None:
            unmapped.append(rel)
            continue
        ct = cp.read_text(encoding="utf-8", errors="replace")
        for rx in RETIRED.values():
            retired_corpus += len(rx.findall(ct))
        sb, cb = body(site_text), strip_scaffold(body(ct), frontmatter(ct).get('title', ''))
        if sb == cb:
            identical.append((rel, how))
            continue
        ratio = difflib.SequenceMatcher(None, sb, cb).ratio()
        d = list(difflib.unified_diff(sb.splitlines(), cb.splitlines(), lineterm="", n=0))
        changed = sum(1 for l in d if l.startswith(("+", "-")) and not l.startswith(("+++", "---")))
        differ.append((rel, cp, how, len(sb), len(cb), ratio, changed))
        if a.verbose:
            first = next((l for l in d if l.startswith(("+", "-")) and not l.startswith(("+++", "---"))), "")
            rows.append((rel, first[:150]))

    print(f"identical bodies : {len(identical)}")
    print(f"differing bodies : {len(differ)}")
    print(f"no counterpart   : {len(unmapped)}")
    print(f"retired forms    : site {retired_site} · corpus {retired_corpus}   "
          f"(a mirror must never raise the site's count)\n")

    if differ:
        print("DIFFERING (site body vs authority):")
        print(f"  {'site file':58s} {'chars':>13s}  {'sim':>5s} {'lines':>5s}")
        for rel, cp, how, ls, lc, ratio, changed in differ:
            print(f"  {rel:58s} {ls:6d}->{lc:<6d} {ratio:5.2f} {changed:5d}   [{how}] {cp.relative_to(root).as_posix()}")
    if unmapped:
        print("\nNO COUNTERPART IN THE AUTHORITY (reported, never guessed):")
        for rel in unmapped:
            print(f"  {rel}")
    if rows:
        print("\nfirst difference per file:")
        for rel, first in rows:
            print(f"  {rel}: {first}")

    if not a.apply:
        print("\ndry run — nothing written. Re-run with --apply after reading the diff.")
        return 0

    only = [x.strip().replace("\\", "/") for x in (a.only or "").split(",") if x.strip()]
    written = 0
    for rel, cp, how, ls, lc, ratio, changed in differ:
        if only and rel.replace("\\", "/") not in only:
            continue
        sf = CONTENT / rel
        # read raw (newline="") and write back in the site file's own ending style: 34 of the 66
        # tracked content files are CRLF, and a text-mode write normalises the whole file to LF,
        # turning a header edit into a full-file diff.
        with open(sf, encoding="utf-8", newline="") as fh:
            raw_site = fh.read()
        nl = "\r\n" if "\r\n" in raw_site else "\n"
        m = FM.match(raw_site)
        head = m.group(0) if m else ""
        ctext = cp.read_text(encoding="utf-8", errors="replace")
        cfm = frontmatter(ctext)
        if str(cfm.get("status", "")).strip().lower() == "deprecated":
            print(f"  skipped (status: deprecated in the Record)  {rel}")
            continue
        body_txt = strip_scaffold(body(ctext), cfm.get("title", ""))
        body_txt = re.sub(r"\r\n|\r|\n", nl, body_txt)
        # Version sync. The site frontmatter is preserved verbatim and only the body is replaced,
        # so a body-only mirror leaves the DISPLAYED version stale - the Record moves to v1.7 while
        # the site keeps serving v1.5. Pull version (and revised, where the site carries it) from
        # the corpus, and print the delta so the sync is checkable rather than silent.
        v_new = cfm.get("version")
        if v_new is not None and str(v_new).strip():
            v_new = str(v_new).strip()
            v_hit = re.search(r"^version:\s*(.+)$", head, re.M)
            if v_hit:
                v_old = v_hit.group(1).strip().strip('"').strip("'")
                if v_old != v_new:
                    head = head[:v_hit.start()] + f'version: "{v_new}"' + head[v_hit.end():]
                    print(f"  version {v_old} -> {v_new}  {rel}")
            else:
                head = head.replace("---", f'---\nversion: "{v_new}"', 1)
                print(f"  version (absent) -> {v_new}  {rel}")
        r_new = cfm.get("revised")
        r_hit = re.search(r"^revised:\s*(.+)$", head, re.M)
        if r_new is not None and r_hit:
            r_old = r_hit.group(1).strip().strip('"').strip("'")
            if r_old != str(r_new).strip():
                head = head[:r_hit.start()] + f'revised: "{str(r_new).strip()}"' + head[r_hit.end():]
                print(f"  revised {r_old} -> {r_new}  {rel}")
        # Section grouping lives in the Record frontmatter (I/II/III). Same reasoning as version:
        # site frontmatter is preserved verbatim, so a body-only mirror would leave the served cards
        # ungroupable and the Part's section headers impossible to place.
        s_new = cfm.get("section")
        if s_new is not None and str(s_new).strip():
            s_new = str(s_new).strip()
            s_hit = re.search(r"^section:\s*(.+)$", head, re.M)
            if s_hit:
                if s_hit.group(1).strip().strip('"').strip("'") != s_new:
                    head = head[:s_hit.start()] + 'section: "' + s_new + '"' + head[s_hit.end():]
            else:
                head = head.replace("---", "---" + chr(10) + 'section: "' + s_new + '"', 1)
        new = head + body_txt + nl
        with open(sf, "w", encoding="utf-8", newline="") as fh:
            fh.write(new)
        written += 1
        print(f"  wrote {rel}")
    print(f"\napplied: {written} file(s). Run the build: bash build.sh")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())