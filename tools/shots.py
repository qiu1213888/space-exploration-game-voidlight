#!/usr/bin/env python3
"""Take the VOIDLIGHT screenshots with headless Chromium (Playwright).

Serves game/ on localhost, opens each ?shot= scene at 1280x720, waits for
the scene to settle, and saves a JPEG into screenshots/. Prints each file
with its byte size and the 256 KiB gate limit. Run from the voidlight repo
root:  ~/workspace/.venv-scrapling/bin/python tools/shots.py
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME_DIR = os.path.join(ROOT, "game")
SHOTS_DIR = os.path.join(ROOT, "screenshots")
PORT = 8123
MAX_BYTES = 262144

SHOTS = [
    ("1-map.jpg", "map"),
    ("2-surface.jpg", "surface"),
    ("3-log.jpg", "log"),
    ("4-start.jpg", "start"),
]


def main() -> int:
    from playwright.sync_api import sync_playwright

    os.makedirs(SHOTS_DIR, exist_ok=True)
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=GAME_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        # Wait for the server to answer.
        for _ in range(50):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/index.html", timeout=1)
                break
            except Exception:
                time.sleep(0.1)
        else:
            print("server did not start", file=sys.stderr)
            return 1

        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox", "--disable-gpu-sandbox"])
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            for name, shot in SHOTS:
                url = f"http://127.0.0.1:{PORT}/index.html?shot={shot}&seed=1"
                page.goto(url)
                page.wait_for_timeout(2500)
                path = os.path.join(SHOTS_DIR, name)
                quality = 82
                while True:
                    page.screenshot(path=path, type="jpeg", quality=quality)
                    size = os.path.getsize(path)
                    if size <= MAX_BYTES or quality <= 40:
                        break
                    quality -= 8
                print(f"{name}: {size} bytes (quality {quality}, limit {MAX_BYTES})")
            if errors:
                print("PAGE ERRORS:", file=sys.stderr)
                for e in errors:
                    print("  " + e, file=sys.stderr)
            browser.close()
        # Report the shots list for the build note.
        print(json.dumps(sorted(os.listdir(SHOTS_DIR)), indent=2))
        return 0
    finally:
        server.terminate()


if __name__ == "__main__":
    raise SystemExit(main())
