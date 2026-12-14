#!/usr/bin/env python3
"""Report GENUINE editorial drift between the site's content/ and the authoritative corpus.

WHY. `content/` is a *presentation derivative* of the corpus, not a byte copy. Comparing raw
bodies (which `mirror_compendium.py` does) reports ~44 differing files, but ~30 of those differ
only because the site applies conventions the corpus does not:

  * heading level      site `## Heading`        vs corpus `### Heading`
  * roman numerals     site `The Void Center…`  vs corpus `I. The Void Center…` (and `i.` in Part V)
  * list markers       site `- G provides …`    vs corpus `G provides …`
  * masthead           site carries `### ~ Compendium of the Collective ~ Thread: …`
  * rules / table seps site `---` and `|---|---|` rows the corpus writes differently

Those are presentation, and treating them as drift is what makes a mirror run look like it must
rewrite the whole corpus back into the site. This checker strips presentation first, so what it
reports is prose the Tribe actually changed.

WHAT IT DOES NOT DO. It never writes. `mirror_compendium.py --apply` remains the only writer, and
it should be used per-file on the drift this tool names — never across everything it lists.

WHY IT IS NOT IN build.sh. The corpus lives outside the repo (C:\\TekTribe\\Overseer\\akashic_research)
and Cloudflare Pages cannot reach it. A deploy-time run would fail on the host. This is a local
tool: run it before a commit, or from a local schedule.

USAGE
    python scripts/check_content_drift.py                 # report to stdout + metadata/drift-report.md
    python scripts/check_content_drift.py --verbose       # + the changed lines per drifting file
    python scripts/check_content_drift.py --corpus <path> # override the authority root
    python scripts/check_content_drift.py --strict        # exit 1 when genuine drift exists

EXIT CODES
    0  ran (drift may or may not exist)
    1  --strict and genuine drift exists
    2  the authority corpus is not reachable (e.g. run on the deploy host)
"""
from __future__ import annotations

import argparse
import difflib
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import mirror_compendium as mirror  # resolver + body/strip_scaffold/frontmatter, kept in one place

SITE = Path(__file__).resolve().parent.parent
DEFAULT_REPORT = SITE / "metadata" / "drift-report.md"

# --- presentation conventions: stripped before comparing -------------------------------
MASTHEAD = re.compile(r"^###\s*~\s*Compendium of [Tt]he Collective")
HEADING = re.compile(r"^#{1,6}\s+")
BULLET = re.compile(r"^[-*+]\s+")
ROMAN = re.compile(r"^(?:[ivxlcdm]{1,7}|[IVXLCDM]{1,7})\.\s+")
RULE = re.compile(r"^(-{3,}|\*{3,}|_{3,})$")
TSEP = re.compile(r"^\|[\s\-:|]+\|$")
BARE_PIPE = re.compile(r"^\|+$")


def normalize(text: str) -> list[str]:
    """Reduce a body to its prose: presentation removed, case-folded, blanks dropped."""
    out: list[str] = []
    for line in text.splitlines():
        if MASTHEAD.match(line):
            continue                        # site-only thread masthead
        line = line.strip()
        if not line or RULE.match(line) or TSEP.match(line) or BARE_PIPE.match(line):
            continue                        # horizontal rules and table separator rows
        line = HEADING.sub("", line)        # heading level is presentation
        line = BULLET.sub("", line)         # list markers are presentation
        line = ROMAN.sub("", line)          # section numbering is presentation
        out.append(line.casefold())
    return out


def compare(site_file: Path, corpus_file: Path):
    """Return (site_body, corpus_body, genuine) for one pair."""
    site_text = site_file.read_text(encoding="utf-8", errors="replace")
    corpus_text = corpus_file.read_text(encoding="utf-8", errors="replace")
    site_body = mirror.body(site_text)
    corpus_body = mirror.strip_scaffold(
        mirror.body(corpus_text), mirror.frontmatter(corpus_text).get("title", "")
    )
    if site_body == corpus_body:
        return site_body, corpus_body, False
    return site_body, corpus_body, normalize(site_body) != normalize(corpus_body)


def changed_lines(site_body: str, corpus_body: str, limit: int = 6) -> list[str]:
    diff = difflib.unified_diff(
        normalize(site_body), normalize(corpus_body), "site", "corpus", lineterm="", n=0
    )
    rows = [d for d in diff if d.startswith(("+", "-")) and not d.startswith(("+++", "---"))]
    return rows[:limit]


def main() -> int:
    ap = argparse.ArgumentParser(description="Report genuine editorial drift in content/.")
    ap.add_argument("--corpus", default=str(mirror.DEFAULT_CORPUS), help="authority root")
    ap.add_argument("--report", default=str(DEFAULT_REPORT), help="markdown report path")
    ap.add_argument("--verbose", action="store_true", help="show changed lines per drifting file")
    ap.add_argument("--strict", action="store_true", help="exit 1 when genuine drift exists")
    a = ap.parse_args()

    authority = Path(a.corpus)
    if not authority.exists():
        print(f"  Content drift: skipped (authority corpus not reachable: {authority})")
        print("  This checker runs locally only — the deploy host cannot see the corpus.")
        return 2

    by_title, by_stem = mirror.corpus_index(authority)

    identical, presentation, genuine, unpaired, clean, unreadable, held = [], [], [], [], [], [], []
    for sf in sorted(mirror.CONTENT.rglob("*.md")):
        rel = sf.relative_to(mirror.CONTENT).as_posix()
        try:
            cp, how = mirror.match(sf, by_title, by_stem)
        except Exception as exc:                      # a broken file must not kill the run
            unreadable.append((rel, str(exc)))
            continue
        if cp is None:
            unpaired.append(rel)
            continue
        # A record the mirror is FORBIDDEN to adopt cannot be drift. mirror_compendium.py skips
        # status: deprecated (the withdrawal-hold guard), so a divergence in such a file is the
        # guard working, not the site lagging a decision. The predicate is duplicated here on
        # purpose - both sides must agree on what "held" means, and they must fail together.
        try:
            _cs = str(mirror.frontmatter(cp.read_text(encoding="utf-8", errors="replace")).get("status", "")).strip().lower()
        except Exception:
            _cs = ""
        if _cs == "deprecated":
            held.append(rel)
            continue
        site_body, corpus_body, is_genuine = compare(sf, cp)
        if site_body == corpus_body:
            clean.append(rel)
        elif is_genuine:
            # report NORMALISED line counts: they are the basis of the comparison, so the
            # delta shown is prose the Tribe changed, not presentation the site applies.
            ns, nc = normalize(site_body), normalize(corpus_body)
            genuine.append((rel, len(ns), len(nc), cp.name))
        else:
            presentation.append(rel)

    total = len(clean) + len(presentation) + len(genuine)
    if held:
        print(f"  {len(held)} file(s) held by the mirror (status: deprecated) - excluded from genuine drift")
        for r in held:
            print(f"    {r}")
    lines: list[str] = []
    add = lines.append

    add(f"  Content drift: {len(genuine)} file(s) carry genuine editorial drift "
        f"(of {total} paired; {len(presentation)} presentation-only, {len(clean)} identical)")

    if genuine:
        add("")
        add("  GENUINE DRIFT (site <- corpus):")
        for rel, s_lines, c_lines, _ in sorted(genuine, key=lambda r: -(r[2] - r[1])):
            add(f"    {rel:<58} {s_lines:>4} -> {c_lines:<4} ({c_lines - s_lines:+d} lines)")

    # verbose detail, written separately so the summary above stays scannable
    if a.verbose and genuine:
        add("")
        add("  CHANGED LINES")
        for rel, _, _, _ in sorted(genuine, key=lambda r: r[0]):
            sf = mirror.CONTENT / rel
            cp, _ = mirror.match(sf, by_title, by_stem)
            site_body, corpus_body, _ = compare(sf, cp)
            add(f"    {rel}")
            for row in changed_lines(site_body, corpus_body):
                add(f"      {row[:160]}")

    if unpaired:
        add("")
        add(f"  NO COUNTERPART IN THE AUTHORITY ({len(unpaired)}) — reported, never guessed:")
        for rel in unpaired:
            add(f"    {rel}")

    if unreadable:
        add("")
        add(f"  UNREADABLE ({len(unreadable)}):")
        for rel, exc in unreadable:
            add(f"    {rel}: {exc}")

    add("")
    add("  Read-only: nothing written to content/. To adopt a file, run")
    add("    python scripts/mirror_compendium.py --apply")
    add("  after reviewing it — never across the whole list.")

    text = "\n".join(lines)
    print(text)

    report_path = Path(a.report)
    try:
        report_path.parent.mkdir(parents=True, exist_ok=True)
        report_path.write_text(
            "# Content drift report\n\n"
            f"authority: `{authority}`\n\n"
            "Presentation is normalised before comparison (heading level, list markers, roman\n"
            "numerals, masthead, rules, table separators). Only prose differences are listed.\n\n"
            "```\n" + text + "\n```\n",
            encoding="utf-8",
        )
        print(f"\n  report: {report_path}")
    except OSError as exc:
        print(f"\n  report not written: {exc}")

    if a.strict and genuine:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())