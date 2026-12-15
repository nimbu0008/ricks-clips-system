#!/usr/bin/env python3
"""Render 42s (1260 frames @ 30fps, 540x960) in small GPU-safe 150-frame (5s) chunks with cooldown."""
import functools
import http.server
import shutil
import socketserver
import subprocess
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r'C:\Users\Acer\Desktop\ricks-clips-system')
OUT_DIR = ROOT / 'test_camera_glide_42s'
FRAMES_DIR = OUT_DIR / '_tmp_frames'
CHUNKS_DIR = OUT_DIR / 'chunks'
OUT_MP4 = OUT_DIR / 'camera_glide_42s.mp4'
TOTAL_FRAMES = 1260
CHUNK_FRAMES = 150  # 5s chunks so GPU stays cool
COOLDOWN_SEC = 3.0
FPS = 30


def main():
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which('ffmpeg')

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()

    url = f'http://127.0.0.1:{port}/test_camera_glide_42s/index.html'
    print(f'Serving {url}, rendering {TOTAL_FRAMES} frames in {CHUNK_FRAMES}f chunks...')

    chunk_files = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle')
        page.wait_for_function('() => window.__READY__ === true')

        for idx, start in enumerate(range(0, TOTAL_FRAMES, CHUNK_FRAMES), 1):
            end = min(TOTAL_FRAMES, start + CHUNK_FRAMES)
            chunk_mp4 = CHUNKS_DIR / f'part_{idx:02d}.mp4'
            chunk_files.append(chunk_mp4)
            if FRAMES_DIR.exists():
                shutil.rmtree(FRAMES_DIR)
            FRAMES_DIR.mkdir(parents=True, exist_ok=True)

            for local_i, f in enumerate(range(start, end)):
                page.evaluate(f'window.__seek({f}, {TOTAL_FRAMES})')
                page.screenshot(path=str(FRAMES_DIR / f'f_{local_i:04d}.jpg'), type='jpeg', quality=90)

            subprocess.run([
                ffmpeg, '-y', '-framerate', str(FPS),
                '-i', str(FRAMES_DIR / 'f_%04d.jpg'),
                '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
                '-pix_fmt', 'yuv420p', str(chunk_mp4),
            ], check=True)
            shutil.rmtree(FRAMES_DIR, ignore_errors=True)
            print(f'  saved chunk {idx} ({start}-{end-1}) -> cooldown {COOLDOWN_SEC}s')
            if end < TOTAL_FRAMES:
                time.sleep(COOLDOWN_SEC)

        browser.close()
    httpd.shutdown()

    concat_txt = CHUNKS_DIR / 'concat.txt'
    concat_txt.write_text('\n'.join(f"file '{c.as_posix()}'" for c in chunk_files), encoding='utf-8')
    subprocess.run([ffmpeg, '-y', '-f', 'concat', '-safe', '0', '-i', str(concat_txt), '-c', 'copy', str(OUT_MP4)], check=True)
    print(f'Done: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
