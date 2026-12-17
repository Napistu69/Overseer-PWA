#!/bin/bash
# Build script for TekTribe Chronicles PWA
# Generates Compendium index + API, then builds Hugo site

set -e

echo "╔══════════════════════════════════════════════════════════╗"
echo "║   TEKTRIBE CHRONICLES - BUILD                            ║"
echo "╚══════════════════════════════════════════════════════════╝"

# Detect script directory (works on Windows/MSYS and Linux)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Step 0a: Wipe the previous output. Hugo writes into public/ WITHOUT removing what it no
# longer generates, so a page whose source was renamed or deleted survives every local
# build. Measured: a dead Part 4 slug (plan-demic_manipulation, renamed to
# Pandemic_Era_Exploitation) was still sitting in public/ and inflated the page census
# 70 vs 68 for a whole week of local measurements. A build that does not start from an
# empty tree is not reproducible, and un-reproducible output makes every census folklore.
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 0a: Clean Output"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
rm -rf public
echo "  wiped public/"

# Step 0a: generated output must go too. static/api/ and static/compendium-index.json are gitignored
# build artifacts, so a dev box that has built before still holds the PREVIOUS rename's text. The
# retired-terminology gate scans them and fails on terms that no longer exist anywhere in source -
# which is exactly the false red that cost the 2026-12-15 audit 105 violations and a rebuild.
rm -rf static/api static/compendium-index.json
echo "  wiped generated static/api + compendium-index.json"

# Step 0: Retired-terminology gate (fail fast, before anything is generated)
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 0: Retired-Terminology Gate"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/check_retired_terms.py

# Daily passages must be verbatim archive text, and the new homepage surfaces
# must keep the Shared Value wording.
python scripts/check_daily_snippets.py

# Step 0b: Content-shape gate (source shapes that render badly)
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 0b: Content-Shape Gate"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/check_content_shape.py

# Step 1: Generate Compendium search index
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 1: Compendium Search Index"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/index_compendium.py

# Step 2: Generate Compendium API endpoints
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 2: Compendium API Endpoints"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/generate_api.py

# Step 3: Build Hugo site
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 3: Hugo Build"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
hugo --gc --minify

# Step 3b: Generate service worker (a build OUTPUT — everything that validates the output
# must run after all generators, or a fresh checkout fails on an artifact that simply has not
# been made yet. That ordering bug is what kept the deploy red today.)
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 3b: Service Worker"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/generate_sw.py

# Step 3c: Shared Value QR codes must encode the displayed address and nothing else.
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 3c: Shared Value QR"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
node --test tests/js/shared-value-qr.test.js

# Step 4: Rendered-output shape check (post-Hugo, against the COMPLETE public/)
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 4: Rendered-Shape Check"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/check_rendered_shape.py

# Step 4b: Every URL the Oracle search can return must be a built page.
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Step 4b: Search Link Check"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
python scripts/check_search_links.py

# Summary
echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║   BUILD COMPLETE                                         ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""
echo "Output: public/"
echo ""

# Verify key files
echo "Verification:"
[ -f public/index.html ] && echo "  ✅ Home page" || echo "  ❌ Home page"
[ -f public/compendium-index.json ] && echo "  ✅ Compendium index" || echo "  ❌ Compendium index"
[ -f public/api/compendium/manifest.json ] && echo "  ✅ API manifest" || echo "  ❌ API manifest"
[ -d public/api/compendium ] && echo "  ✅ API files ($(ls public/api/compendium/*.json 2>/dev/null | wc -l) files)" || echo "  ❌ API files"
[ -f public/oracle/index.html ] && echo "  ✅ Oracle page" || echo "  ❌ Oracle page"
[ -f public/governance/index.html ] && echo "  ✅ Governance page" || echo "  ❌ Governance page"
[ -f public/manifest.json ] && echo "  ✅ PWA manifest" || echo "  ❌ PWA manifest"
[ -f public/sw.js ] && echo "  ✅ Service worker" || echo "  ❌ Service worker"
[ -f public/api/daily-snippets.json ] && echo "  ✅ Daily snippets" || echo "  ❌ Daily snippets"
[ -f public/voices/index.html ] && echo "  ✅ Tribe Voices" || echo "  ❌ Tribe Voices"
python - << 'PY'
from pathlib import Path
sw = Path("public/sw.js").read_text(encoding="utf-8")
need = "'/api/daily-snippets.json'"
print("  ✅ Daily snippets precached" if need in sw else "  ❌ Daily snippets precached")
if need not in sw:
    raise SystemExit(1)
PY
