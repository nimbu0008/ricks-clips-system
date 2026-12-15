#!/usr/bin/env python3
"""Render 60s (1440f @ 24fps, 360x640) zero-cut kinetic drone showcase in 12x 5s GPU-safe chunks."""
import functools, http.server, shutil, socketserver, subprocess, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r'C:\Users\Acer\Desktop\ricks-clips-system')
OUT_DIR = ROOT / 'test_camera_glide_42s'
FRAMES_DIR = OUT_DIR / '_tmp_60s_frames'
CHUNKS_DIR = OUT_DIR / 'chunks_60s'
OUT_MP4 = OUT_DIR / 'onetake_60s_kinetic.mp4'
TOTAL_FRAMES, CHUNK_FRAMES, FPS, COOLDOWN = 1440, 120, 24, 2.5


def main():
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which('ffmpeg')
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = f'http://127.0.0.1:{port}/test_camera_glide_42s/onetake_60s_kinetic.html'
    chunks = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--use-angle=swiftshader'])
        page = browser.new_page(viewport={'width': 360, 'height': 640}, device_scale_factor=1)
        page.goto(url, wait_until='networkidle')
        page.wait_for_function('() => window.__READY__ === true')
        for idx, start in enumerate(range(0, TOTAL_FRAMES, CHUNK_FRAMES), 1):
            end = min(TOTAL_FRAMES, start + CHUNK_FRAMES)
            cmp4 = CHUNKS_DIR / f'part_{idx:02d}.mp4'
            chunks.append(cmp4)
            if FRAMES_DIR.exists(): shutil.rmtree(FRAMES_DIR)
            FRAMES_DIR.mkdir(parents=True, exist_ok=True)
            for li, f in enumerate(range(start, end)):
                page.evaluate(f'window.__seek({f})')
                page.screenshot(path=str(FRAMES_DIR / f'f_{li:04d}.jpg'), type='jpeg', quality=88)
            subprocess.run([ffmpeg, '-y', '-framerate', str(FPS), '-i', str(FRAMES_DIR / 'f_%04d.jpg'),
                            '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', str(cmp4)], check=True)
            shutil.rmtree(FRAMES_DIR, ignore_errors=True)
            print(f'  saved chunk {idx}/12 ({start}-{end-1}) -> cooldown {COOLDOWN}s')
            if end < TOTAL_FRAMES: time.sleep(COOLDOWN)
        browser.close()
    httpd.shutdown()
    ctxt = CHUNKS_DIR / 'concat.txt'
    ctxt.write_text('\n'.join(f"file '{c.as_posix()}'" for c in chunks), encoding='utf-8')
    subprocess.run([ffmpeg, '-y', '-f', 'concat', '-safe', '0', '-i', str(ctxt), '-c', 'copy', str(OUT_MP4)], check=True)
    print(f'Done: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
