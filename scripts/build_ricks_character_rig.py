#!/usr/bin/env python3
"""Procedural Ricks Clips 2.5D character rig generator.

Pure code: no reference pixels copied, no image-gen APIs. Draws every body
part with Bezier/superellipse math on transparent canvases.
"""
import json, math, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "ricks_character"
ASSETS.mkdir(parents=True, exist_ok=True)

# ---- measured-ish targets from REF_MICRO_DATASET/04_characters_ink ----
W = 180          # head width px (final)
H = int(0.93 * W)  # head height (h/w 0.93)
SCALE = 4        # supersample for anti-alias
INK = (40, 28, 48, 255)        # plum ink #281c30
SKIN = (254, 249, 246, 255)    # bright cream face
BODY = (120, 145, 175, 255)    # coat
PANTS = (70, 80, 100, 255)
SHADOW = (120, 100, 150, 120)  # lavender crescent
PROP = (200, 160, 80, 255)

CANVAS = (540, 960)


def ss(n):
    return n * SCALE


def new_canvas(w=CANVAS[0], h=CANVAS[1]):
    return Image.new("RGBA", (ss(w), ss(h)), (0, 0, 0, 0))


def down(img):
    return img.resize(CANVAS, Image.LANCZOS)


def bezier_points(p0, p1, p2, p3, n=24):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = (mt**3) * p0[0] + 3 * (mt**2) * t * p1[0] + 3 * mt * (t**2) * p2[0] + (t**3) * p3[0]
        y = (mt**3) * p0[1] + 3 * (mt**2) * t * p1[1] + 3 * mt * (t**2) * p2[1] + (t**3) * p3[1]
        pts.append((x, y))
    return pts


def superellipse_head(cx, cy, w, h, n_top=1.7, n_bot=2.26, egg=-0.125, asym=0.10, wobble=0.01):
    # build point list around ellipse-ish bean head
    pts = []
    N = 64
    for i in range(N):
        a = 2 * math.pi * i / N
        # base ellipse
        x = (w / 2) * math.cos(a)
        y = (h / 2) * math.sin(a)
        # egg shift: move lower half down slightly
        if y > 0:
            y = y * (1 + egg)
        # asym cheek bulge toward +x (facing right)
        if x > 0:
            x = x * (1 + asym * math.cos(a))
        else:
            x = x * (1 - asym * 0.5)
        # wobble
        x += w * wobble * math.sin(5 * a)
        y += h * wobble * math.cos(7 * a)
        # superellipse-ish rounding: adjust radius by exponent blend top/bot
        # approximate: soften top (n_top lower exponent => more rounded) already via ellipse
        pts.append(((cx + x) * SCALE, (cy + y) * SCALE))
    return pts


def inflate(pts, factor=1.05):
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    return [(cx + (x - cx) * factor, cy + (y - cy) * factor) for x, y in pts]


def draw_poly(draw, pts, fill, outline=True, inflate_factor=1.04):
    if outline:
        draw.polygon(inflate(pts, inflate_factor), fill=INK)
    draw.polygon(pts, fill=fill)


def limb_poly(P0, P1, P2, w0, w1, w2):
    def norm(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) + 1e-6
        return (-dy / L, dx / L)
    n0 = norm(P0, P1)
    n1 = norm(P1, P2)
    outer = []
    outer.append((P0[0] * SCALE + n0[0] * w0 / 2 * SCALE, P0[1] * SCALE + n0[1] * w0 / 2 * SCALE))
    outer.append((P1[0] * SCALE + n0[0] * w1 / 2 * SCALE, P1[1] * SCALE + n0[1] * w1 / 2 * SCALE))
    outer.append((P1[0] * SCALE + n1[0] * w1 / 2 * SCALE, P1[1] * SCALE + n1[1] * w1 / 2 * SCALE))
    outer.append((P2[0] * SCALE + n1[0] * w2 / 2 * SCALE, P2[1] * SCALE + n1[1] * w2 / 2 * SCALE))
    inner = []
    inner.append((P2[0] * SCALE - n1[0] * w2 / 2 * SCALE, P2[1] * SCALE - n1[1] * w2 / 2 * SCALE))
    inner.append((P1[0] * SCALE - n1[0] * w1 / 2 * SCALE, P1[1] * SCALE - n1[1] * w1 / 2 * SCALE))
    inner.append((P1[0] * SCALE - n0[0] * w1 / 2 * SCALE, P1[1] * SCALE - n0[1] * w1 / 2 * SCALE))
    inner.append((P0[0] * SCALE - n0[0] * w0 / 2 * SCALE, P0[1] * SCALE - n0[1] * w0 / 2 * SCALE))
    return outer + inner


def draw_head(draw, cx, cy, expr="neutral"):
    pts = superellipse_head(cx, cy, W, H)
    draw_poly(draw, pts, SKIN, outline=True, inflate_factor=1.035)
    # lavender shadow crescent on lower-left
    cres = [(cx * SCALE + (W * 0.1) * SCALE, (cy + H * 0.15) * SCALE)]
    # simple crescent: draw ellipse-ish via polygon approximation
    cres_pts = []
    for i in range(24):
        a = math.pi * 0.9 + (math.pi * 1.2) * i / 23
        rx = W * 0.42
        ry = H * 0.38
        cres_pts.append(((cx + rx * math.cos(a)) * SCALE, (cy + H * 0.22 + ry * math.sin(a)) * SCALE))
    draw.polygon(cres_pts, fill=(150, 130, 180, 90))
    # eyes
    eye_spacing = 0.26 * W
    face_shift = 0.08 * W  # toward facing (right)
    ex = cx + face_shift
    ey = cy - H * 0.05
    for sx in (-1, 1):
        eox = ex + sx * (eye_spacing / 2)
        eoy = ey
        # eye white
        er = 0.09 * W
        eye_pts = []
        for i in range(20):
            a = 2 * math.pi * i / 20
            eye_pts.append(((eox + er * math.cos(a)) * SCALE, (eoy + er * 0.7 * math.sin(a)) * SCALE))
        draw.polygon(eye_pts, fill=(255, 255, 255, 255))
        draw.polygon(inflate(eye_pts, 1.0), fill=INK)  # outline
        # pupil
        pr = 0.04 * W
        if expr == "blink":
            # shut eye line
            draw.line([( (eox - er)*SCALE, eoy*SCALE), ((eox+er)*SCALE, eoy*SCALE)], fill=INK, width=int(3*SCALE))
        else:
            pup = []
            for i in range(16):
                a = 2 * math.pi * i / 16
                pup.append(((eox + pr * math.cos(a)) * SCALE, (eoy + pr * math.sin(a)) * SCALE))
            draw.polygon(pup, fill=(30, 20, 40, 255))
    # brows
    for sx in (-1, 1):
        eox = ex + sx * (eye_spacing / 2)
        by = ey - 0.16 * W
        draw.line([((eox - 0.12*W)*SCALE, (by)*SCALE), ((eox + 0.12*W)*SCALE, (by - sx*0.03*W)*SCALE)],
                  fill=INK, width=int(2.5*SCALE))
    # mouth
    mx = cx + face_shift * 0.5
    my = cy + H * 0.28
    if expr == "smile":
        pts = bezier_points((mx - 0.18*W, my), (mx - 0.09*W, my + 0.12*W),
                            (mx + 0.09*W, my + 0.12*W), (mx + 0.18*W, my))
        for i in range(len(pts) - 1):
            draw.line([(pts[i][0]*SCALE, pts[i][1]*SCALE), (pts[i+1][0]*SCALE, pts[i+1][1]*SCALE)], fill=INK, width=int(2.5*SCALE))
    elif expr == "talk":
        draw.ellipse([(mx-0.12*W)*SCALE, (my-0.08*W)*SCALE, (mx+0.12*W)*SCALE, (my+0.12*W)*SCALE], fill=(60, 30, 40, 255), outline=INK, width=int(2*SCALE))
    else:
        draw.line([((mx-0.15*W)*SCALE, my*SCALE), ((mx+0.15*W)*SCALE, my*SCALE)], fill=INK, width=int(2*SCALE))
    # nose tiny
    draw.ellipse([(cx+face_shift*0.3-3)*SCALE, (cy+H*0.08-3)*SCALE, (cx+face_shift*0.3+3)*SCALE, (cy+H*0.08+3)*SCALE], fill=INK)


def draw_torso(draw, cx, top_y, bot_y):
    tw_top = 0.72 * W
    tw_bot = 0.95 * W
    pts = [
        (cx - tw_top / 2, top_y),
        (cx + tw_top / 2, top_y),
        (cx + tw_bot / 2, bot_y - 0.15 * W),
        (cx + tw_bot / 2 - 0.08 * W, bot_y),
        (cx - tw_bot / 2 + 0.08 * W, bot_y),
        (cx - tw_bot / 2, bot_y - 0.15 * W),
    ]
    pts = [(x * SCALE, y * SCALE) for x, y in pts]
    draw_poly(draw, pts, BODY, outline=True, inflate_factor=1.03)
    # collar
    collar = [(cx - 0.25*W, top_y+0.05*W), (cx + 0.25*W, top_y+0.05*W),
              (cx + 0.18*W, top_y+0.22*W), (cx - 0.18*W, top_y+0.22*W)]
    collar = [(x*SCALE, y*SCALE) for x, y in collar]
    draw.polygon(collar, fill=(90, 110, 140, 255))


def draw_hand(draw, hx, hy, pose="open"):
    hr = 0.07 * W
    # palm
    palm = []
    for i in range(20):
        a = 2 * math.pi * i / 20
        palm.append(((hx + hr * math.cos(a)) * SCALE, (hy + hr * 0.85 * math.sin(a)) * SCALE))
    draw.polygon(inflate(palm, 1.04), fill=INK)
    draw.polygon(palm, fill=SKIN)
    # fingers
    if pose == "open":
        for k in range(4):
            fx = hx - 0.06*W + k*0.04*W
            fy = hy - 0.12*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.03*W)*SCALE, (fy+0.14*W)*SCALE],
                                    radius=int(0.015*W*SCALE), fill=SKIN, outline=INK, width=int(1.5*SCALE))
    elif pose == "grip":
        for k in range(4):
            fx = hx - 0.05*W + k*0.035*W
            fy = hy - 0.06*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.03*W)*SCALE, (fy+0.10*W)*SCALE],
                                    radius=int(0.015*W*SCALE), fill=SKIN, outline=INK, width=int(1.5*SCALE))
    elif pose == "point":
        # index finger extended
        draw.rounded_rectangle([(hx-0.02*W)*SCALE, (hy-0.22*W)*SCALE, (hx+0.02*W)*SCALE, (hy+0.02*W)*SCALE],
                                radius=int(0.01*W*SCALE), fill=SKIN, outline=INK, width=int(1.5*SCALE))
        for k in range(3):
            fx = hx + 0.03*W + k*0.03*W
            fy = hy - 0.06*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.025*W)*SCALE, (fy+0.09*W)*SCALE],
                                    radius=int(0.012*W*SCALE), fill=SKIN, outline=INK, width=int(1.5*SCALE))


def draw_foot(draw, fx, fy):
    # simple shoe
    pts = [(fx-0.12*W, fy-0.04*W), (fx+0.18*W, fy-0.04*W), (fx+0.20*W, fy+0.06*W),
           (fx-0.10*W, fy+0.08*W)]
    pts = [(x*SCALE, y*SCALE) for x, y in pts]
    draw.polygon(inflate(pts, 1.03), fill=INK)
    draw.polygon(pts, fill=(50, 40, 60, 255))


def draw_character(draw, pose):
    cx = CANVAS[0] / 2
    feet_y = 860
    head_cy = 360
    neck_y = head_cy + H * 0.46
    torso_top_y = neck_y + 4
    torso_bot_y = neck_y + 1.35 * H
    shoulder_y = torso_top_y + 0.08 * H
    shoulder_off = 0.38 * W
    hip_y = torso_bot_y - 0.1 * H
    hip_off = 0.34 * W
    ls = (cx - shoulder_off + 0.06*W, shoulder_y)
    rs = (cx + shoulder_off - 0.06*W, shoulder_y)
    lh = (cx - hip_off + 0.06*W, hip_y)
    rh = (cx + hip_off - 0.06*W, hip_y)

    # contact shadow
    sh = [(cx-0.6*W, feet_y-0.05*W), (cx+0.6*W, feet_y-0.05*W),
          (cx+0.7*W, feet_y+0.12*W), (cx-0.7*W, feet_y+0.12*W)]
    sh = [(x*SCALE, y*SCALE) for x, y in sh]
    draw.ellipse([ (cx-0.7*W)*SCALE, (feet_y-0.1*W)*SCALE, (cx+0.7*W)*SCALE, (feet_y+0.18*W)*SCALE],
                 fill=(20, 15, 30, 110))

    # legs
    ua = 0.055 * W  # limb thickness
    if pose == "neutral":
        lk = (lh[0] - 0.06*W, lh[1] + 0.95*H)
        lf = (lh[0] - 0.10*W, lh[1] + 1.95*H)
        rk = (rh[0] + 0.06*W, rh[1] + 0.95*H)
        rf = (rh[0] + 0.10*W, rh[1] + 1.95*H)
    elif pose == "bend90":
        lk = (lh[0], lh[1] + 0.95*H)
        lf = (lh[0] + 0.95*H, lh[1] + 0.95*H)
        rk = (rh[0], rh[1] + 0.95*H)
        rf = (rh[0] - 0.95*H, rh[1] + 0.95*H)
    elif pose == "stride":
        lk = (lh[0] - 0.08*W, lh[1] + 0.85*H)
        lf = (lh[0] - 0.35*W, lh[1] + 1.9*H)
        rk = (rh[0] + 0.08*W, rh[1] + 0.85*H)
        rf = (rh[0] + 0.35*W, rh[1] + 1.9*H)
    elif pose == "reach":
        lk = (lh[0] - 0.12*W, lh[1] + 0.9*H)
        lf = (lh[0] - 0.28*W, lh[1] + 1.95*H)
        rk = (rh[0] + 0.06*W, rh[1] + 0.9*H)
        rf = (rh[0] + 0.12*W, rh[1] + 1.95*H)
    else:
        lk, lf, rk, rf = (lh[0], lh[1]+0.95*H), (lh[0], lh[1]+1.95*H), (rh[0], rh[1]+0.95*H), (rh[0], rh[1]+1.95*H)

    # left leg
    poly = limb_poly(lh, lk, lf, 0.065*W, 0.055*W, 0.05*W)
    draw.polygon(poly, fill=PANTS)
    draw.polygon(inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.0), fill=INK) if False else None
    # outline by redrawing slightly larger? We'll draw ink under via inflate of whole poly
    ink_poly = inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.025)
    ink_poly = [(x*SCALE, y*SCALE) for x, y in ink_poly]
    draw.polygon(ink_poly, fill=INK)
    draw.polygon(poly, fill=PANTS)
    draw_foot(draw, lf[0], lf[1])
    # right leg
    poly = limb_poly(rh, rk, rf, 0.065*W, 0.055*W, 0.05*W)
    ink_poly = inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.025)
    ink_poly = [(x*SCALE, y*SCALE) for x, y in ink_poly]
    draw.polygon(ink_poly, fill=INK)
    draw.polygon(poly, fill=PANTS)
    draw_foot(draw, rf[0], rf[1])

    # torso
    draw_torso(draw, cx, torso_top_y, torso_bot_y)

    # neck connector
    neck_pts = [(cx-0.12*W, neck_y-0.05*W),(cx+0.12*W, neck_y-0.05*W),
                (cx+0.18*W, torso_top_y+0.1*W),(cx-0.18*W, torso_top_y+0.1*W)]
    neck_pts = [(x*SCALE,y*SCALE) for x,y in neck_pts]
    draw.polygon(inflate([(p[0]/SCALE,p[1]/SCALE) for p in neck_pts],1.03), fill=INK)
    draw.polygon(neck_pts, fill=SKIN)
    # arms
    if pose == "neutral":
        le = (ls[0] - 0.10*W, ls[1] + 0.9*H)
        lh_ = (ls[0] - 0.18*W, ls[1] + 1.8*H)
        re = (rs[0] + 0.10*W, rs[1] + 0.9*H)
        rh_ = (rs[0] + 0.18*W, rs[1] + 1.8*H)
    elif pose == "bend90":
        le = (ls[0], ls[1] + 0.9*H)
        lh_ = (ls[0] + 0.9*H, ls[1] + 0.9*H)
        re = (rs[0], rs[1] + 0.9*H)
        rh_ = (rs[0] - 0.9*H, rs[1] + 0.9*H)
    elif pose == "stride":
        le = (ls[0] - 0.05*W, ls[1] + 0.85*H)
        lh_ = (ls[0] - 0.12*W, ls[1] + 1.75*H)
        re = (rs[0] + 0.2*W, rs[1] + 0.6*H)
        rh_ = (rs[0] + 0.5*W, rs[1] + 1.4*H)
    elif pose == "reach":
        le = (ls[0] - 0.05*W, ls[1] + 0.9*H)
        lh_ = (ls[0] - 0.12*W, ls[1] + 1.8*H)
        re = (rs[0] + 0.6*W, rs[1] + 0.2*H)
        rh_ = (rs[0] + 1.5*W, rs[1] + 0.05*H)
    else:
        le, lh_, re, rh_ = (ls[0], ls[1]+0.9*H), (ls[0], ls[1]+1.8*H), (rs[0], rs[1]+0.9*H), (rs[0], rs[1]+1.8*H)

    for (s, e, hpt) in [(ls, le, lh_), (rs, re, rh_)]:
        poly = limb_poly(s, e, hpt, 0.055*W, 0.048*W, 0.04*W)
        ink_poly = inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.025)
        ink_poly = [(x*SCALE, y*SCALE) for x, y in ink_poly]
        draw.polygon(ink_poly, fill=INK)
        draw.polygon(poly, fill=BODY)
        draw_hand(draw, hpt[0], hpt[1], "open" if pose != "reach" else ("grip" if hpt is rh_ else "open"))

    if pose == "reach":
        # prop in right hand
        px, py = rh_[0] + 0.05*W, rh_[1]
        prop_pts = [(px-0.12*W, py-0.08*W), (px+0.12*W, py-0.08*W), (px+0.12*W, py+0.08*W), (px-0.12*W, py+0.08*W)]
        prop_pts = [(x*SCALE, y*SCALE) for x, y in prop_pts]
        draw.polygon(inflate([(p[0]/SCALE, p[1]/SCALE) for p in prop_pts], 1.04), fill=INK)
        draw.polygon(prop_pts, fill=PROP)

    # head
    draw_head(draw, cx, head_cy, "neutral" if pose != "reach" else "smile")

    # hat/cap (above eyebrows, small)
    cap_cy = head_cy - H*0.42
    cap_pts = []
    for i in range(24):
        a = 2*math.pi*i/24
        cap_pts.append(((cx + (W*0.55)*math.cos(a))*SCALE, (cap_cy + (H*0.18)*math.sin(a))*SCALE))
    draw.polygon(inflate([(p[0]/SCALE,p[1]/SCALE) for p in cap_pts],1.04), fill=INK)
    draw.polygon(cap_pts, fill=(60,70,90,255))


def render_pose(pose):
    img = new_canvas()
    draw = ImageDraw.Draw(img)
    draw_character(draw, pose)
    return down(img)


def generate_parts():
    # head part
    img = new_canvas(240, 240)
    d = ImageDraw.Draw(img)
    # draw head centered
    cx, cy = 120, 120
    pts = superellipse_head(cx, cy, W, H)
    # shift to canvas center
    pts = [(p[0] - (CANVAS[0]/2 - 120)*SCALE, p[1] - (360-120)*SCALE) for p in pts]
    draw_poly(d, pts, SKIN, outline=True, inflate_factor=1.035)
    draw_head(d, cx, cy, "neutral") if False else None
    # simpler: reuse draw_head with offset by translating? draw_head uses absolute CANVAS coords. Instead draw on full canvas then crop.
    full = new_canvas()
    dd = ImageDraw.Draw(full)
    draw_head(dd, CANVAS[0]/2, 360, "neutral")
    head_box = (int((CANVAS[0]/2 - W*0.6)*SCALE), int((360 - H*0.6)*SCALE),
                int((CANVAS[0]/2 + W*0.6)*SCALE), int((360 + H*0.6)*SCALE))
    head_crop = full.crop(head_box).resize((240, 240), Image.LANCZOS)
    head_crop.save(ASSETS / "head.png")

    # torso part
    full = new_canvas()
    dd = ImageDraw.Draw(full)
    draw_torso(dd, CANVAS[0]/2, 360 + H*0.46 + 4, 360 + H*0.46 + 1.35*H)
    tb = (int((CANVAS[0]/2 - W*0.6)*SCALE), int((360 + H*0.4)*SCALE),
          int((CANVAS[0]/2 + W*0.6)*SCALE), int((360 + H*1.9)*SCALE))
    full.crop(tb).resize((240, 300), Image.LANCZOS).save(ASSETS / "torso.png")

    # limb parts: vertical segments
    def make_limb_part(length_px, thick, fname):
        w = int(thick * 4 + 40)
        h = int(length_px + 40)
        c = Image.new("RGBA", (w*SCALE, h*SCALE), (0,0,0,0))
        d = ImageDraw.Draw(c)
        # simple vertical tapered capsule
        x0 = w*SCALE//2
        y0 = 20*SCALE
        y1 = y0 + length_px*SCALE
        poly = [(x0 - thick*SCALE/2, y0), (x0 + thick*SCALE/2, y0),
                (x0 + thick*SCALE/3, y1), (x0 - thick*SCALE/3, y1)]
        inkp = inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.03)
        inkp = [(x*SCALE, y*SCALE) for x, y in inkp]
        d.polygon(inkp, fill=INK)
        d.polygon(poly, fill=BODY)
        down_part = c.resize((w, h), Image.LANCZOS)
        down_part.save(ASSETS / fname)

    make_limb_part(0.9*H, 0.055*W, "upper_arm.png")
    make_limb_part(0.85*H, 0.048*W, "forearm.png")
    make_limb_part(1.0*H, 0.065*W, "thigh.png")
    make_limb_part(1.0*H, 0.055*W, "shin.png")

    # hand variants
    for hp in ("open", "grip", "point"):
        full = new_canvas(120, 120)
        dd = ImageDraw.Draw(full)
        draw_hand(dd, 60, 60, hp)
        full.resize((120, 120), Image.LANCZOS).save(ASSETS / f"hand_{hp}.png")

    # face expressions
    for expr in ("neutral", "blink", "talk", "smile"):
        full = new_canvas(240, 240)
        dd = ImageDraw.Draw(full)
        # draw just face circle + features by using draw_head on small canvas via offset
        draw_head(dd, 120, 120, expr)
        # crop central
        full.resize((240, 240), Image.LANCZOS).save(ASSETS / f"face_{expr}.png")


def main():
    # 4-pose sheet
    poses = [("neutral", "Pose1_Neutral"), ("bend90", "Pose2_Bend90"), ("stride", "Pose3_Stride"), ("reach", "Pose4_Reach")]
    imgs = []
    for p, _ in poses:
        imgs.append(render_pose(p))
    # compose horizontal strip
    strip = Image.new("RGBA", (CANVAS[0]*4, CANVAS[1]), (0, 0, 0, 0))
    for i, im in enumerate(imgs):
        strip.paste(im, (i*CANVAS[0], 0), im)
    strip.save(ASSETS / "ricks_character_4pose_sheet.png")
    for p, name in poses:
        render_pose(p).save(ASSETS / f"{name}.png")

    generate_parts()

    # manifest
    manifest = {
        "canvas": {"width": CANVAS[0], "height": CANVAS[1]},
        "head_width_px": W,
        "head_height_px": H,
        "ink_hex_range": ["#201628", "#2f1d28"],
        "taper_ratio": "2.9-3.5x",
        "parts": [
            {"name": "head", "file": "head.png", "pivot": [0.5, 0.5]},
            {"name": "torso", "file": "torso.png", "pivot": [0.5, 0.0]},
            {"name": "upper_arm", "file": "upper_arm.png", "pivot": [0.5, 0.0]},
            {"name": "forearm", "file": "forearm.png", "pivot": [0.5, 0.0]},
            {"name": "thigh", "file": "thigh.png", "pivot": [0.5, 0.0]},
            {"name": "shin", "file": "shin.png", "pivot": [0.5, 0.0]},
            {"name": "hand_open", "file": "hand_open.png", "pivot": [0.5, 0.0]},
            {"name": "hand_grip", "file": "hand_grip.png", "pivot": [0.5, 0.0]},
            {"name": "hand_point", "file": "hand_point.png", "pivot": [0.5, 0.0]},
        ],
        "bones": [
            "root", "pelvis", "spine", "neck", "head",
            "l_upper_arm", "l_forearm", "l_hand",
            "r_upper_arm", "r_forearm", "r_hand",
            "l_thigh", "l_shin", "l_foot",
            "r_thigh", "r_shin", "r_foot",
        ],
        "poses": ["Pose1_Neutral", "Pose2_Bend90", "Pose3_Stride", "Pose4_Reach"],
        "prop_socket": "r_hand",
        "face_layers": ["face_neutral", "face_blink", "face_talk", "face_smile"],
    }
    (ASSETS / "rig_manifest.json").write_text(json.dumps(manifest, indent=2))
    print("Generated:", ASSETS)


if __name__ == "__main__":
    main()
