#!/usr/bin/env python3
"""Fast 24s low-poly Astronaut camera-clone renderer in 120-frame (5s) GPU-safe chunks."""
import functools, http.server, shutil, socketserver, subprocess, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(r'C:\Users\Acer\Desktop\ricks-clips-system')
OUT_DIR = ROOT / 'test_camera_glide_42s'
FRAMES_DIR = OUT_DIR / '_tmp_astro_frames'
CHUNKS_DIR = OUT_DIR / 'astro_chunks'
OUT_MP4 = OUT_DIR / 'astronaut_cam_clone.mp4'
TOTAL_FRAMES, CHUNK_FRAMES, FPS, COOLDOWN = 576, 120, 24, 2.0


def main():
    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which('ffmpeg')
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = f'http://127.0.0.1:{port}/test_camera_glide_42s/astronaut_clone.html'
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
                page.evaluate(f'window.__seek({f}, {TOTAL_FRAMES})')
                page.screenshot(path=str(FRAMES_DIR / f'f_{li:04d}.jpg'), type='jpeg', quality=90)
            subprocess.run([ffmpeg, '-y', '-framerate', str(FPS), '-i', str(FRAMES_DIR / 'f_%04d.jpg'),
                            '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', str(cmp4)], check=True)
            shutil.rmtree(FRAMES_DIR, ignore_errors=True)
            if end < TOTAL_FRAMES: time.sleep(COOLDOWN)
        browser.close()
    httpd.shutdown()
    ctxt = CHUNKS_DIR / 'concat.txt'
    ctxt.write_text('\n'.join(f"file '{c.as_posix()}'" for c in chunks), encoding='utf-8')
    subprocess.run([ffmpeg, '-y', '-f', 'concat', '-safe', '0', '-i', str(ctxt), '-c', 'copy', str(OUT_MP4)], check=True)
    print(f'Done: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
