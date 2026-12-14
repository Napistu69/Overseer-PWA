#!/usr/bin/env python3
"""
Retired-terminology gate for the PWA content tree.

Fails the build if a retired term survives into rendered site content.
The site is a pure derivation of the corpus: the corpus may keep retired
forms inside `ai_assist` provenance strings as audit trail (standing
2026-10-01 ruling), but nothing retired may reach a rendered page.

Retired forms are declared once, below. Add a form here when a ruling
retires it, so the gate and the ruling cannot drift apart.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content"

# Every source tree whose text can reach a rendered page. Templates count:
# a hardcoded nav label is rendered content just as much as markdown is.
# `static/api` is generated from content/ but is SERVED verbatim, so a stale copy there
# republishes retired text even when every markdown source is clean — it is gated too.
# `data/` feeds the homepage, the daily passages, TekTools, Silicon Companions and the
# Roadmap through site.Data, so its strings render just like markdown does.
SCAN_ROOTS = [
    CONTENT_DIR,
    ROOT / "data",
    ROOT / "layouts",
    ROOT / "themes",
    ROOT / "static" / "api",
]
SCAN_SUFFIXES = {".md", ".html", ".xml", ".json", ".toml", ".yaml", ".yml", ".js"}

# Mutual Mesh ruling (Dec 14, 2026, bridge #29): every variant name for the connective web
# becomes "the Mutual Mesh". Legitimate forms stay untouched and are NOT listed here:
# "Akashic Records", "Handoff Mesh", "Weave the Mesh", plain "the Mesh", and real biology
# ("mycelial network", "Living Network"). Horizontal whitespace only, as for the naming rule.
_H = r"[ \t\u00a0]+"
MESH_LABEL = "Mutual Mesh ruling: old mesh variant"

# (human label, compiled pattern)
RETIRED = [
    ("pandemic-era term", re.compile(r"plan-?demic", re.IGNORECASE)),
    ("dotted GOLIATH", re.compile(r"G\.O\.L\.I\.A\.T\.H\.")),
    ("dotted ARC", re.compile(r"A\.R\.C\.")),
    ("dotted FUD", re.compile(r"F\.U\.D\.")),
    # Naming ruling: Æ is the name, Overseer is the title. "Overseer Æ" reverses them and
    # drift-back has recurred by hand several times — the gate is what makes it undeployable.
    # Horizontal whitespace only: adjacency must be same-line, or a line break between two
    # innocent lines reads as a retired form (that false positive is why this is spelled out).
    ("naming: Æ is the name, Overseer the title", re.compile(r"Overseer[ \t\u00a0]+Æ")),
    # Term correction: the Compendium renders "Petro Goliath".
    ("retired term: Petrol Goliath", re.compile(r"Petrol[ \t\u00a0]+Goliath")),
    # Weaver ruling Dec 13, 2026 (bridge #27): the transition-doctrine term is retired and
    # standardized on "planetary realignment". Covers the spaced phrase and the tag slug.
    # "Awaken the Fire" (the movement name) and inner-light uses of "fire" stay.
    ("retired term: use planetary realignment", re.compile(r"Fire(?:[ \t\u00a0]+|-)Transition", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Akashic" + _H + r"Mycelial" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Mycelial" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Mycorrhizal" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"(?:Æ|Ae)thereal" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"(?:Æ|Ae)theric" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"\baetheric-mesh\b", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Guardian(?:'s|’s|s)?" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Hive-?Mind" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"\b(?:living|digital|uncensorable)" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Organic" + _H + r"Fiber-?Optic" + _H + r"Mesh", re.IGNORECASE)),
    (MESH_LABEL, re.compile(r"Akashic" + _H + r"field", re.IGNORECASE)),
]

# Lines allowed to carry a retired form. The Hugo alias keeps the old URL
# resolving, so the retired slug legitimately appears in frontmatter — and in the
# generated API, which renders that same alias inside JSON (`"aliases": [...]`) and
# inside the raw-markdown field. The exemption is positional: a retired form that
# appears AFTER an `aliases` key on the same line is an alias path, not content.
ALLOWED_LINE = re.compile(r"^\s*aliases\s*:")

# A markdown file with `draft: true` is never rendered (build.sh does not pass
# --buildDrafts), so it cannot put a retired form on a page. The SpectraSphere is withheld
# this way (PR #87) and is not edited while the Weaver's hold stands.
DRAFT = re.compile(r"^draft:\s*true\s*$", re.MULTILINE)

# Files held by an open Weaver ruling. Only the Mutual Mesh variants are waived, and only
# until the held Record copy is mirrored; every other retired form still fails the build.
# Remove an entry the day its hold is lifted.
MESH_HELD = {
    # The Spore as the ARK: Record v1.7 (status: seed) awaits the Weaver's ruling on serving it.
    "The_Spore_as_the_ARK",
}


def is_alias_path(line: str, match_start: int) -> bool:
    return line.rfind("aliases", 0, match_start) != -1


def is_draft(path: Path, text: str) -> bool:
    if path.suffix.lower() != ".md" or not text.startswith("---"):
        return False
    end = text.find("\n---", 3)
    return bool(DRAFT.search(text[: end if end != -1 else len(text)]))


def mesh_held(path: Path) -> bool:
    return any(key in path.name for key in MESH_HELD)


HELD_KEYS = ("path", "file_path", "source", "thread_url", "url", "slug")


def scan_json(rel, data, violations):
    """Walk a JSON tree. A record whose path names a MESH_HELD file waives only the Mutual Mesh
    variants for its own subtree, so the aggregated compendium index follows the same hold
    as the markdown it was generated from."""
    def walk(node, where, held):
        if isinstance(node, dict):
            held = held or any(
                isinstance(node.get(k), str) and any(h.lower() in node[k].lower() for h in MESH_HELD)
                for k in HELD_KEYS
            )
            for k, v in node.items():
                if k == "aliases":
                    continue
                walk(v, f"{where}/{k}", held)
        elif isinstance(node, list):
            for i, v in enumerate(node):
                walk(v, f"{where}/{i}", held)
        elif isinstance(node, str):
            for line in node.splitlines() or [node]:
                if ALLOWED_LINE.match(line):
                    continue
                for label, pattern in RETIRED:
                    if held and label == MESH_LABEL:
                        continue
                    m = pattern.search(line)
                    if m and not is_alias_path(line, m.start()):
                        violations.append((rel, where or "/", label, m.group(0), line.strip()[:100]))
    walk(data, "", False)


def main():
    violations = []
    scanned = 0
    skipped = []
    for root in SCAN_ROOTS:
        if not root.exists():
            continue
        for path in sorted(root.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in SCAN_SUFFIXES:
                continue
            rel = path.relative_to(ROOT)
            try:
                text = path.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            if is_draft(path, text):
                skipped.append(rel)
                continue
            scanned += 1
            held = mesh_held(path)
            if path.suffix.lower() == ".json":
                try:
                    data = json.loads(text)
                except ValueError:
                    data = None
                if data is not None:
                    if held:
                        data = {"path": path.name, "body": data}
                    scan_json(rel, data, violations)
                    continue
            is_toml = path.suffix.lower() == ".toml"
            for lineno, line in enumerate(text.splitlines(), 1):
                if ALLOWED_LINE.match(line):
                    continue
                # A TOML comment never reaches a page (data/nav.toml documents the old
                # dotted Covenant label in one). Only values render.
                if is_toml and line.lstrip().startswith("#"):
                    continue
                for label, pattern in RETIRED:
                    if held and label == MESH_LABEL:
                        continue
                    m = pattern.search(line)
                    if m and not is_alias_path(line, m.start()):
                        violations.append((rel, lineno, label, m.group(0), line.strip()[:100]))

    if violations:
        print("  RETIRED-TERMINOLOGY GATE FAILED")
        for rel, lineno, label, found, snippet in violations:
            print(f"    {rel}:{lineno}  [{label}] \"{found}\"")
            print(f"      {snippet}")
        print(f"\n  {len(violations)} violation(s). Retired terms must not reach rendered content.")
        return 1

    print(f"  Retired-terminology gate: clean ({len(RETIRED)} forms checked, {scanned} files scanned, 0 hits)")
    for rel in skipped:
        print(f"    skipped (draft: true, not rendered): {rel}")
    if MESH_HELD:
        print(f"    Mutual Mesh variants waived while held: {', '.join(sorted(MESH_HELD))}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
