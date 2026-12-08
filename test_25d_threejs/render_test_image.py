import functools
import http.server
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent.resolve()
OUT_IMG = ROOT / "test_25d_output.png"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()

        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(viewport={"width": 1080, "height": 1920})
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.on("console", lambda msg: print("CONSOLE:", msg.type, msg.text) if msg.type == "error" else None)
            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
            try:
                page.wait_for_function("window.__READY__ === true", timeout=8000)
            except Exception as e:
                print("WAIT ERROR:", e, "PAGE ERRORS:", errors)
            time.sleep(0.3)
            page.screenshot(path=str(OUT_IMG))
            browser.close()

        httpd.shutdown()
        if errors:
            print("PAGE ERRORS:", errors)
        else:
            print("Rendered successfully:", OUT_IMG)


if __name__ == "__main__":
    main()
