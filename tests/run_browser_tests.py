import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def find_chrome_executable():
    env_bin = os.environ.get("CHROME_BIN")
    if env_bin and os.path.isfile(env_bin):
        return env_bin

    for name in ("chrome", "google-chrome", "chromium", "chromium-browser"):
        found = shutil.which(name)
        if found:
            return found

    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.join(
            os.environ.get("LOCALAPPDATA", ""),
            "Google",
            "Chrome",
            "Application",
            "chrome.exe",
        ),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            return path
    return None


def run_chrome(chrome_exe, args, user_data_dir):
    cmd = [
        chrome_exe,
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--allow-file-access-from-files",
        f"--user-data-dir={user_data_dir}",
        *args,
    ]
    return subprocess.run(cmd, capture_output=True, text=True, timeout=30)


def main():
    chrome_exe = find_chrome_executable()
    if not chrome_exe:
        print("FAIL: Chrome/Chromium executable not found. Set CHROME_BIN to override.")
        sys.exit(1)

    keep_artifacts = os.environ.get("GCT_KEEP_ARTIFACTS") == "1"
    work_dir = tempfile.mkdtemp(prefix="gct-test-")
    user_data_dir = os.path.join(work_dir, "profile")
    os.makedirs(user_data_dir, exist_ok=True)

    sp_screenshot = os.path.join(work_dir, "sidepanel-preview.png")
    gemini_light_screenshot = os.path.join(work_dir, "gemini-transparent-light.png")
    gemini_dark_screenshot = os.path.join(work_dir, "gemini-transparent-dark.png")

    try:
        harness_uri = pathlib.Path(os.path.join(ROOT_DIR, "tests", "test-harness.html")).as_uri()
        proc = run_chrome(
            chrome_exe,
            [
                "--window-size=1280,800",
                "--virtual-time-budget=15000",
                "--dump-dom",
                harness_uri,
            ],
            user_data_dir,
        )
        if proc.returncode != 0:
            print("Chrome test run failed:", proc.stderr)
            sys.exit(1)

        m = re.search(r'<pre id="test-results-json">(.*?)</pre>', proc.stdout, re.S)
        if not m:
            print("Could not find test-results-json in DOM output. LEN=", len(proc.stdout))
            sys.exit(1)

        raw_json = m.group(1).strip()
        if raw_json.startswith("RUNNING"):
            print("Tests did not finish within virtual-time-budget:", raw_json)
            sys.exit(1)

        summary = json.loads(raw_json)
        print(
            f"Browser Tests: {summary['passed']}/{summary['total']} passed, "
            f"pageErrors={len(summary['pageErrors'])}"
        )
        for item in summary["results"]:
            status = "PASS" if item["passed"] else f"FAIL ({item.get('error')})"
            print(f" - {item['name']}: {status}")

        if summary["pageErrors"]:
            print("Page Errors:", summary["pageErrors"])

        for mode, out_path in [("light", gemini_light_screenshot), ("dark", gemini_dark_screenshot)]:
            shot_proc = run_chrome(
                chrome_exe,
                [
                    "--window-size=1280,760",
                    "--virtual-time-budget=3000",
                    f"--screenshot={out_path}",
                    f"{harness_uri}?visual={mode}",
                ],
                user_data_dir,
            )
            if shot_proc.returncode != 0 or not os.path.isfile(out_path):
                print(f"Visual screenshot ({mode}) failed:", shot_proc.stderr)
                sys.exit(1)

        sp_uri = pathlib.Path(
            os.path.join(ROOT_DIR, "gemini-custom-theme", "sidepanel", "sidepanel.html")
        ).as_uri()
        sp_dom_proc = run_chrome(
            chrome_exe,
            [
                "--window-size=440,1200",
                "--virtual-time-budget=3000",
                "--dump-dom",
                sp_uri,
            ],
            user_data_dir,
        )
        if sp_dom_proc.returncode != 0:
            print("Side panel DOM dump failed:", sp_dom_proc.stderr)
            sys.exit(1)

        sp_dom = sp_dom_proc.stdout
        palette_tiles = len(re.findall(r'class="sp-palette-tile', sp_dom))
        seg_btns = len(re.findall(r'class="sp-seg-btn', sp_dom))
        pos_btns = len(re.findall(r'class="sp-pos-btn', sp_dom))
        size_chips = len(re.findall(r'class="sp-size-chip', sp_dom))
        has_title = '<h1 class="sp-title">Giao diện</h1>' in sp_dom
        has_ui_sliders = (
            'id="slider-conv-transparency"' in sp_dom
            and 'id="slider-sidebar-transparency"' in sp_dom
            and 'id="slider-prompt-transparency"' in sp_dom
            and 'id="slider-glass-blur"' in sp_dom
            and 'id="toggle-text-contrast"' in sp_dom
            and 'id="btn-reset-ui-appearance"' in sp_dom
        )
        print(
            f"Side Panel UI Check: title={has_title}, uiControls={has_ui_sliders}, "
            f"paletteTiles={palette_tiles}, modeButtons={seg_btns}, posButtons={pos_btns}, sizeChips={size_chips}"
        )
        if not (has_title and has_ui_sliders and palette_tiles == 20 and seg_btns == 3 and pos_btns == 9 and size_chips == 4):
            print("Side Panel UI check failed!")
            sys.exit(1)

        sp_proc = run_chrome(
            chrome_exe,
            [
                "--window-size=440,1200",
                "--virtual-time-budget=3000",
                f"--screenshot={sp_screenshot}",
                sp_uri,
            ],
            user_data_dir,
        )
        if sp_proc.returncode != 0 or not os.path.isfile(sp_screenshot):
            print("Side panel screenshot failed:", sp_proc.stderr)
            sys.exit(1)

        if keep_artifacts:
            print(f"Artifacts kept in: {work_dir}")

        if summary["failed"] > 0 or len(summary["pageErrors"]) > 0:
            sys.exit(1)
    finally:
        if not keep_artifacts:
            shutil.rmtree(work_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
