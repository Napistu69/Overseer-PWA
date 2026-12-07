#!/usr/bin/env python3
"""Publish a mirror of the built site to IPFS via the Pinata CLI.

Why this exists: every byte the Tribe reads today is fetched through one Cloudflare edge
from one origin. This produces an address that resolves without either of them.

    python scripts/publish_mirror.py              # dry run: build the manifest, upload nothing
    python scripts/publish_mirror.py --publish    # pin public/ and write the pointer

A dry run is the default on purpose. Uploading a 32 MB bundle to a paid pinning account
should never be something that happens because a script was invoked without arguments.

Credentials: the Pinata CLI stores its own JWT (`pinata auth <jwt>`). This script never reads,
prints or stores a token; it shells out to the CLI and reads only the CID it prints.
"""
import argparse
import hashlib
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
PUBLIC = SITE / "public"
STATIC_POINTER = SITE / "static" / "mirror.json"
LOCAL_MANIFEST = SITE / "mirror" / "manifest.json"

SCHEMA = "tektribe-mirror/1"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def git_commit() -> str:
    try:
        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=SITE, text=True, stderr=subprocess.DEVNULL
        ).strip()
    except Exception:
        return "unknown"


def build_manifest() -> dict:
    if not PUBLIC.exists():
        sys.exit("public/ is missing — run bash build.sh first")

    files = []
    total = 0
    for path in sorted(PUBLIC.rglob("*")):
        if not path.is_file():
            continue
        size = path.stat().st_size
        total += size
        files.append({
            "path": path.relative_to(PUBLIC).as_posix(),
            "sha256": sha256_file(path),
            "size": size,
        })

    # Deterministic identity of this exact archive: order-sensitive over path+digest only,
    # so the same content produces the same bundle hash regardless of mtime or host.
    digest = hashlib.sha256()
    for entry in files:
        digest.update(entry["path"].encode())
        digest.update(entry["sha256"].encode())

    sitemap = PUBLIC / "sitemap.xml"
    return {
        "schema": SCHEMA,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "commit": git_commit(),
        "file_count": len(files),
        "total_bytes": total,
        "bundle_sha256": digest.hexdigest(),
        "sitemap_sha256": sha256_file(sitemap) if sitemap.exists() else None,
        "cid": None,
        "files": files,
    }


def pin(manifest: dict) -> str:
    """Upload public/ as a directory and return the root CID."""
    name = f"overseer-ae-{manifest['generated_at'].replace(':', '').replace('-', '')}"
    cmd = ["pinata", "upload", str(PUBLIC), "--name", name, "--cid-only"]
    print(f"  pinning {manifest['file_count']} files / {manifest['total_bytes']:,} B as {name}")
    try:
        out = subprocess.run(cmd, cwd=SITE, capture_output=True, text=True, timeout=1800)
    except FileNotFoundError:
        sys.exit("pinata CLI not on PATH")
    except subprocess.TimeoutExpired:
        sys.exit("pinata upload timed out after 30 minutes")

    if out.returncode != 0:
        sys.stderr.write(out.stderr[-2000:] if out.stderr else "(no stderr)\n")
        sys.exit(f"pinata upload failed with exit {out.returncode}")

    cid = out.stdout.strip().splitlines()[-1].strip() if out.stdout.strip() else ""
    if not cid or len(cid) < 20:
        sys.exit(f"pinata returned no usable CID: {out.stdout!r}")
    return cid


def main() -> int:
    ap = argparse.ArgumentParser(description="Publish the built site to IPFS via Pinata.")
    ap.add_argument("--publish", action="store_true",
                    help="actually upload to Pinata; without this the script only reports")
    args = ap.parse_args()

    manifest = build_manifest()
    print(f"  files       : {manifest['file_count']:,}")
    print(f"  bytes       : {manifest['total_bytes']:,}")
    print(f"  bundle      : {manifest['bundle_sha256'][:16]}…")
    print(f"  sitemap     : {(manifest['sitemap_sha256'] or 'absent')[:16]}…")
    print(f"  commit      : {manifest['commit'][:12]}")

    if not args.publish:
        LOCAL_MANIFEST.parent.mkdir(parents=True, exist_ok=True)
        LOCAL_MANIFEST.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        print(f"\n  DRY RUN — nothing uploaded. Manifest: {LOCAL_MANIFEST}")
        print("  Re-run with --publish once the Pinata CLI is authorised.")
        return 0

    cid = pin(manifest)
    manifest["cid"] = cid

    LOCAL_MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    LOCAL_MANIFEST.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # The served pointer: what a reader (or an agent) needs to find the archive off-CDN.
    pointer = {k: manifest[k] for k in
               ("schema", "generated_at", "commit", "file_count", "total_bytes",
                "bundle_sha256", "sitemap_sha256", "cid")}
    pointer["gateways"] = [
        f"https://{cid}.ipfs.dweb.link/",
        f"https://gateway.pinata.cloud/ipfs/{cid}/",
        f"https://ipfs.io/ipfs/{cid}/",
    ]
    STATIC_POINTER.parent.mkdir(parents=True, exist_ok=True)
    STATIC_POINTER.write_text(json.dumps(pointer, indent=2) + "\n", encoding="utf-8")

    print(f"\n  CID         : {cid}")
    print(f"  pointer     : {STATIC_POINTER.relative_to(SITE)}  (ships on the NEXT build)")
    print(f"  verify      : https://{cid}.ipfs.dweb.link/")
    return 0


if __name__ == "__main__":
    sys.exit(main())