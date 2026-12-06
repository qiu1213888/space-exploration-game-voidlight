#!/usr/bin/env python3
"""Interactive smoke test: play VOIDLIGHT for real (no ?shot= staging).

Opens game/index.html, presses Enter, thrusts toward a planet with the
keyboard, and screenshots the result. Fails (exit 1) on any page error.
Run from the voidlight repo root:
  ~/workspace/.venv-scrapling/bin/python tools/playtest.py
"""
import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME_DIR = os.path.join(ROOT, "game")
OUT = "/tmp/voidlight-playtest.jpg"
PORT = 8124


def main() -> int:
    from playwright.sync_api import sync_playwright

    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=GAME_DIR,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/index.html", timeout=1)
                break
            except Exception:
                time.sleep(0.1)
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox"])
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            errors = []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{PORT}/index.html")
            page.wait_for_timeout(800)
            page.keyboard.press("Enter")
            page.wait_for_timeout(500)
            # Thrust up-left for 1.5 s, then brake.
            page.keyboard.down("w")
            page.keyboard.down("a")
            page.wait_for_timeout(1500)
            page.keyboard.up("w")
            page.keyboard.up("a")
            page.keyboard.down(" ")
            page.wait_for_timeout(600)
            page.keyboard.up(" ")
            # Open the log overlay, then close it.
            page.keyboard.press("l")
            page.wait_for_timeout(400)
            page.keyboard.press("l")
            page.wait_for_timeout(400)
            page.screenshot(path=OUT, type="jpeg", quality=82)
            print(f"playtest screenshot: {OUT} ({os.path.getsize(OUT)} bytes)")
            if errors:
                print("PAGE ERRORS:")
                for e in errors:
                    print("  " + e)
                return 1
            print("no page errors; game plays")
            browser.close()
        return 0
    finally:
        server.terminate()


if __name__ == "__main__":
    raise SystemExit(main())
