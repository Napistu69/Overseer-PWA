#!/usr/bin/env python3
"""Content-hash CSS and JS in public/ and rewrite references to those URLs.

A document and its stylesheet must move together. /css/nav.css kept the same
URL across builds, and both the HTTP cache (max-age of several hours) and the
service worker's cache.add() would keep the previous bytes. New HTML then
painted the collapse control with the old sheet.

sw.js is left at a stable URL so the browser can check for an update.
The unhashed file is kept as a copy of the same bytes, so a page that still
asks for /css/nav.css does not 404 during the rollout.
"""
import hashlib
import os

TEXT_EXT = {'.html', '.css', '.js'}
ASSET_EXT = {'.css', '.js'}


def digest(data):
    return hashlib.sha256(data).hexdigest()[:8]


def rev_url(url, file_digest):
    base, ext = os.path.splitext(url)
    return base + '.' + file_digest + ext


def to_url(rel_path):
    rel_path = rel_path.replace('\\', '/')
    return '/' + rel_path


def rewrite(text, mapping):
    for old in sorted(mapping, key=len, reverse=True):
        text = text.replace(old, mapping[old])
    return text


def _is_already_hashed(name):
    base, ext = os.path.splitext(name)
    stem, dot, maybe = base.rpartition('.')
    return bool(stem) and len(maybe) == 8 and all(c in '0123456789abcdef' for c in maybe)


def list_text_files(public_dir):
    found = []
    for root, dirs, files in os.walk(public_dir):
        dirs[:] = [d for d in dirs if d != '.git']
        for name in files:
            ext = os.path.splitext(name)[1].lower()
            if ext not in TEXT_EXT:
                continue
            if name == 'sw.js':
                continue
            if _is_already_hashed(name):
                continue
            found.append(os.path.join(root, name))
    return found


def fingerprint_tree(public_dir):
    """Rewrite public_dir in place. Returns {old_url: new_url}."""
    public_dir = os.path.abspath(public_dir)
    paths = list_text_files(public_dir)
    original = {}
    for path in paths:
        original[path] = open(path, 'r', encoding='utf-8').read()

    def url_of(path):
        rel = os.path.relpath(path, public_dir)
        return to_url(rel)

    assets = [p for p in paths if os.path.splitext(p)[1].lower() in ASSET_EXT]

    def apply(mapping):
        return {p: rewrite(original[p], mapping) for p in original}

    mapping = {}
    current = original
    for _ in range(6):
        current = apply(mapping)
        nxt = {}
        for path in assets:
            nxt[url_of(path)] = rev_url(url_of(path), digest(current[path].encode('utf-8')))
        if nxt == mapping:
            break
        mapping = nxt
    else:
        current = apply(mapping)

    for path in paths:
        body = current[path]
        if body != original[path]:
            with open(path, 'w', encoding='utf-8', newline='\n') as fh:
                fh.write(body)
        if path not in assets:
            continue
        new_url = mapping[url_of(path)]
        hashed_name = os.path.basename(new_url)
        dest = os.path.join(os.path.dirname(path), hashed_name)
        with open(dest, 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(body)

    return mapping
