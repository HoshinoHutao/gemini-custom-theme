import json
import os
import re
import struct
import sys

EXT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "gemini-custom-theme"))

REQUIRED_PRESETS = [
    "Blue",
    "Slate",
    "Periwinkle",
    "Lavender Blue",
    "Mint",
    "Teal",
    "Sage",
    "Green",
    "Yellow",
    "Amber",
    "Peach",
    "Coral",
    "Rose",
    "Pink",
    "Purple",
    "Violet",
]

FORBIDDEN_PATTERNS = [
    (re.compile(r"\beval\s*\("), "eval() usage"),
    (re.compile(r"\bnew\s+Function\s*\("), "new Function() usage"),
    (re.compile(r"\bdocument\.write\s*\("), "document.write() usage"),
    (re.compile(r"google-analytics\.com|googletagmanager\.com|mixpanel|segment\.io"), "analytics endpoint"),
    (re.compile(r"https?://(?!gemini\.google\.com)"), "unexpected external URL"),
]


def check_png(path, expected_size):
    with open(path, "rb") as f:
        data = f.read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG signature: {path}"
    chunk_len, chunk_type = struct.unpack("!I4s", data[8:16])
    assert chunk_type == b"IHDR" and chunk_len == 13, f"Invalid IHDR: {path}"
    w, h = struct.unpack("!II", data[16:24])
    assert (w, h) == (expected_size, expected_size), f"{path} size {w}x{h} != {expected_size}x{expected_size}"


def main():
    errors = []

    manifest_path = os.path.join(EXT_DIR, "manifest.json")
    if not os.path.isfile(manifest_path):
        print("FAIL: manifest.json missing")
        sys.exit(1)

    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    assert manifest.get("manifest_version") == 3, "manifest_version must be 3"
    assert manifest.get("name") == "Gemini Custom Theme", "Unexpected extension name"
    assert set(manifest.get("permissions", [])) == {"storage", "sidePanel"}, f"Unexpected permissions: {manifest.get('permissions')}"
    assert "host_permissions" not in manifest, "Unnecessary host_permissions present"

    # Verify icons
    for size_str, rel_path in manifest.get("icons", {}).items():
        full = os.path.join(EXT_DIR, rel_path)
        assert os.path.isfile(full), f"Missing icon: {full}"
        check_png(full, int(size_str))

    # Verify side_panel & background
    sp_path = os.path.join(EXT_DIR, manifest["side_panel"]["default_path"])
    assert os.path.isfile(sp_path), f"Missing side panel: {sp_path}"
    sw_path = os.path.join(EXT_DIR, manifest["background"]["service_worker"])
    assert os.path.isfile(sw_path), f"Missing service worker: {sw_path}"

    # Verify content scripts & strict Gemini host match
    cs_list = manifest.get("content_scripts", [])
    assert len(cs_list) == 1, "Expected 1 content_scripts entry"
    cs = cs_list[0]
    assert cs.get("matches") == ["https://gemini.google.com/*"], f"Invalid matches: {cs.get('matches')}"
    for rel in cs.get("css", []) + cs.get("js", []):
        full = os.path.join(EXT_DIR, rel)
        assert os.path.isfile(full), f"Missing content script asset: {full}"

    # Verify 16+ required presets
    palettes_path = os.path.join(EXT_DIR, "shared", "palettes.js")
    with open(palettes_path, "r", encoding="utf-8") as f:
        palettes_src = f.read()
    for name in REQUIRED_PRESETS:
        if f"name: '{name}'" not in palettes_src:
            errors.append(f"Missing required preset '{name}' in shared/palettes.js")

    # Security & privacy scan across all source files
    for root_dir, _, files in os.walk(EXT_DIR):
        for fname in files:
            if not fname.endswith((".js", ".html", ".css", ".json")):
                continue
            fpath = os.path.join(root_dir, fname)
            rel_fpath = os.path.relpath(fpath, EXT_DIR)
            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()
            for pattern, desc in FORBIDDEN_PATTERNS:
                for match in pattern.finditer(content):
                    # Allow gemini.google.com links/matches and standard xmlns SVG namespace
                    snippet = content[max(0, match.start() - 10) : match.end() + 30]
                    if "www.w3.org/2000/svg" in snippet:
                        continue
                    errors.append(f"{rel_fpath}: forbidden pattern ({desc}): {snippet.strip()}")

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(" -", e)
        sys.exit(1)

    print("PASS: manifest.json, PNG icons (16/32/48/128), 16+ presets, and security/privacy static checks all passed.")


if __name__ == "__main__":
    main()
