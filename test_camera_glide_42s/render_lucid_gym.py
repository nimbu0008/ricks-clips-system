#!/usr/bin/env python3
"""Render 4s (96f @ 24fps, 540x960) Lucid Gym 2.5D character PlaneGeometry + depth-map preview."""
import functools
import http.server
import shutil
import socketserver
import subprocess
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r'C:\Users\Acer\Desktop\ricks-clips-system')
OUT_DIR = ROOT / 'test_camera_glide_42s'
FRAMES_DIR = OUT_DIR / '_tmp_lucid_gym_frames'
OUT_MP4 = OUT_DIR / 'lucid_gym_25d_preview.mp4'
TOTAL_FRAMES, FPS = 96, 24


def main():
    if FRAMES_DIR.exists():
        shutil.rmtree(FRAMES_DIR)
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which('ffmpeg')
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = f'http://127.0.0.1:{port}/test_camera_glide_42s/lucid_gym_demo.html'
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=1)
        page.on('pageerror', lambda err: print('PAGEERROR:', err))
        page.goto(url, wait_until='networkidle')
        page.wait_for_function('() => window.__READY__ === true')
        for f in range(TOTAL_FRAMES):
            page.evaluate(f'window.__seek({f})')
            page.screenshot(path=str(FRAMES_DIR / f'f_{f:04d}.jpg'), type='jpeg', quality=92)
        browser.close()
    httpd.shutdown()

    subprocess.run([
        ffmpeg, '-y', '-framerate', str(FPS),
        '-i', str(FRAMES_DIR / 'f_%04d.jpg'),
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', str(OUT_MP4),
    ], check=True)
    shutil.rmtree(FRAMES_DIR, ignore_errors=True)
    print(f'Done: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
