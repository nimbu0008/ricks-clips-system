#!/usr/bin/env python3
"""Procedural Mother Chod (Ricks Clips style) character rig generator.

Pure code: no reference pixels copied, no image-gen APIs. Draws every body
part with superellipse/Bezier math on transparent canvases.
"""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "mother_chod"
ASSETS.mkdir(parents=True, exist_ok=True)

W = 180
H = int(0.93 * W)
SCALE = 4
INK = (32, 22, 40, 255)
SKIN = (254, 249, 246, 255)
BODY = (150, 105, 150, 255)
PANTS = (70, 55, 80, 255)
SHADOW = (150, 130, 180, 110)
PROP = (200, 160, 80, 255)
HAT = (75, 55, 45, 255)
CANVAS = (540, 960)


def ss(n):
    return int(n * SCALE)


def new_canvas(w=CANVAS[0], h=CANVAS[1]):
    return Image.new("RGBA", (ss(w), ss(h)), (0, 0, 0, 0))


def down(img):
    return img.resize(CANVAS, Image.LANCZOS)


def inflate(pts, factor=1.0):
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    return [(cx + (x - cx) * factor, cy + (y - cy) * factor) for x, y in pts]


def ink_width_for_point(x, y, cx, cy, w, h):
    # thicker on bottom/shadow side
    ny = (y - cy) / max(h, 1)
    base = 3.5 * SCALE
    if ny > 0:
        return base * (1.0 + 0.9 * min(1.0, ny))
    return base * 0.75


def draw_ink_outline(draw, pts, cx, cy, w, h, close=True):
    # variable-width outline via per-segment lines
    if not pts:
        return
    seq = list(pts) + ([pts[0]] if close else [])
    for i in range(len(seq) - 1):
        x0, y0 = seq[i]
        x1, y1 = seq[i + 1]
        wid = int(max(1, ink_width_for_point((x0+x1)/2, (y0+y1)/2, cx, cy, w, h)))
        draw.line([(x0*SCALE, y0*SCALE), (x1*SCALE, y1*SCALE)], fill=INK, width=wid)


def superellipse_head(cx, cy, w, h, n_top=1.7, n_bot=2.26, egg=-0.125, asym=0.10, wobble=0.01):
    pts = []
    N = 96
    for i in range(N):
        a = 2 * math.pi * i / N
        cosv = math.cos(a)
        sinv = math.sin(a)
        # top/bottom exponent
        n = n_top if sinv <= 0 else n_bot
        # superellipse parametric
        ex = (abs(cosv) ** (2.0 / n)) * (1 if cosv >= 0 else -1)
        ey = (abs(sinv) ** (2.0 / n)) * (1 if sinv >= 0 else -1)
        x = (w / 2) * ex
        y = (h / 2) * ey
        if y > 0:
            y = y * (1 + egg)
        # asym cheek bulge toward +x
        if x >= 0:
            x = x * (1 + asym * (0.6 + 0.4 * max(0, -sinv)))
        else:
            x = x * (1 - asym * 0.35)
        # wobble
        x += w * wobble * math.sin(5 * a)
        y += h * wobble * math.cos(7 * a)
        pts.append((cx + x, cy + y))
    return pts


def limb_poly(P0, P1, P2, w0, w1, w2):
    def norm(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) + 1e-6
        return (-dy / L, dx / L)
    n0 = norm(P0, P1)
    n1 = norm(P1, P2)
    outer = [
        (P0[0] + n0[0] * w0 / 2, P0[1] + n0[1] * w0 / 2),
        (P1[0] + n0[0] * w1 / 2, P1[1] + n0[1] * w1 / 2),
        (P1[0] + n1[0] * w1 / 2, P1[1] + n1[1] * w1 / 2),
        (P2[0] + n1[0] * w2 / 2, P2[1] + n1[1] * w2 / 2),
    ]
    inner = [
        (P2[0] - n1[0] * w2 / 2, P2[1] - n1[1] * w2 / 2),
        (P1[0] - n1[0] * w1 / 2, P1[1] - n1[1] * w1 / 2),
        (P1[0] - n0[0] * w1 / 2, P1[1] - n0[1] * w1 / 2),
        (P0[0] - n0[0] * w0 / 2, P0[1] - n0[1] * w0 / 2),
    ]
    return outer + inner


def draw_poly_fill(draw, pts, fill, cx, cy, w, h):
    sp = [(x * SCALE, y * SCALE) for x, y in pts]
    draw.polygon(sp, fill=fill)
    # outline
    draw_ink_outline(draw, pts, cx, cy, w, h, close=True)


def draw_head(draw, cx, cy, expr="neutral"):
    pts = superellipse_head(cx, cy, W, H, n_top=2.0, n_bot=2.0, asym=0.0, egg=-0.05, wobble=0.0)
    # fill
    sp = [(x * SCALE, y * SCALE) for x, y in pts]
    draw.polygon(sp, fill=SKIN)
    draw_ink_outline(draw, pts, cx, cy, W, H)
    # lavender shadow crescent lower-left
    # (lavender shadow crescent omitted in standalone PNG to avoid mustache-like artifact;
    #  applied subtly in the Three.js cardShade layer at runtime)
    # eyes
    eye_spacing = 0.26 * W
    face_shift = 0.08 * W
    ex = cx + face_shift
    ey = cy - H * 0.06
    er = 0.11 * W
    for sx in (-1, 1):
        eox = ex + sx * (eye_spacing / 2)
        eoy = ey
        # eye white
        eye_pts = []
        for i in range(24):
            a = 2 * math.pi * i / 24
            eye_pts.append((eox + er * math.cos(a), eoy + er * 0.62 * math.sin(a)))
        draw.polygon([(x*SCALE, y*SCALE) for x, y in eye_pts], fill=(255, 255, 255, 255))
        draw_ink_outline(draw, eye_pts, eox, eoy, er*2, er*2)
        # pupil
        pr = 0.02 * W
        if expr == "blink":
            draw.line([((eox - er)*SCALE, eoy*SCALE), ((eox + er)*SCALE, eoy*SCALE)], fill=INK, width=int(2.5*SCALE))
        else:
            pup = []
            for i in range(16):
                a = 2 * math.pi * i / 16
                pup.append((eox + pr * math.cos(a), eoy + pr * math.sin(a)))
            draw.polygon([(x*SCALE, y*SCALE) for x, y in pup], fill=(28, 18, 38, 255))
    # glasses frames
    for sx in (-1, 1):
        eox = ex + sx * (eye_spacing / 2)
        eoy = ey
        gf = []
        for i in range(24):
            a = 2 * math.pi * i / 24
            gf.append((eox + (er+0.035*W) * math.cos(a), eoy + (er*0.62+0.03*W) * math.sin(a)))
        draw_ink_outline(draw, gf, eox, eoy, (er+0.035*W)*2, (er*0.62+0.03*W)*2)
    # brows
    for sx in (-1, 1):
        eox = ex + sx * (eye_spacing / 2)
        by = ey - 0.16 * W
        draw.line([((eox - 0.11*W)*SCALE, by*SCALE), ((eox + 0.11*W)*SCALE, (by - sx*0.025*W)*SCALE)],
                  fill=INK, width=int(2.4*SCALE))
    # mouth
    mx = cx + face_shift * 0.4
    my = cy + H * 0.26
    if expr == "smile":
        # bezier smile
        pts = []
        for i in range(13):
            t = i / 12.0
            x = (mx - 0.18*W) + (0.36*W)*t
            y = my + 0.10*W * math.sin(math.pi * t)
            pts.append((x, y))
        for i in range(len(pts)-1):
            draw.line([(pts[i][0]*SCALE, pts[i][1]*SCALE), (pts[i+1][0]*SCALE, pts[i+1][1]*SCALE)], fill=INK, width=int(2.2*SCALE))
    elif expr == "talk":
        draw.ellipse([(mx-0.11*W)*SCALE, (my-0.07*W)*SCALE, (mx+0.11*W)*SCALE, (my+0.10*W)*SCALE],
                     fill=(55, 28, 38, 255), outline=INK, width=int(2*SCALE))
    else:
        draw.line([((mx-0.14*W)*SCALE, my*SCALE), ((mx+0.14*W)*SCALE, my*SCALE)], fill=INK, width=int(2*SCALE))
    # nose
    draw.ellipse([(cx+face_shift*0.25-2.5)*SCALE, (cy+H*0.08-2.5)*SCALE,
                  (cx+face_shift*0.25+2.5)*SCALE, (cy+H*0.08+2.5)*SCALE], fill=INK)


def draw_torso(draw, cx, top_y, bot_y):
    tw_top = 0.62 * W
    tw_bot = 0.82 * W
    pts = [
        (cx - tw_top / 2, top_y),
        (cx + tw_top / 2, top_y),
        (cx + tw_bot / 2, bot_y - 0.12 * W),
        (cx + tw_bot / 2 - 0.08 * W, bot_y),
        (cx - tw_bot / 2 + 0.08 * W, bot_y),
        (cx - tw_bot / 2, bot_y - 0.12 * W),
    ]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in pts], fill=BODY)
    draw_ink_outline(draw, pts, cx, (top_y+bot_y)/2, tw_bot, bot_y-top_y)
    # collar
    collar = [(cx - 0.24*W, top_y+0.04*W), (cx + 0.24*W, top_y+0.04*W),
              (cx + 0.16*W, top_y+0.20*W), (cx - 0.16*W, top_y+0.20*W)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in collar], fill=(75, 105, 145, 255))
    # sash
    sash_y = top_y + 0.55 * (bot_y - top_y)
    sash = [(cx - tw_bot*0.48, sash_y), (cx + tw_bot*0.48, sash_y),
            (cx + tw_bot*0.48, sash_y+0.10*W), (cx - tw_bot*0.48, sash_y+0.10*W)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in sash], fill=(245, 240, 235, 255))
    # apron bib
    bib = [(cx - 0.22*W, top_y+0.22*(bot_y-top_y)), (cx + 0.22*W, top_y+0.22*(bot_y-top_y)),
           (cx + 0.18*W, sash_y), (cx - 0.18*W, sash_y)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in bib], fill=(245, 240, 235, 255))


def draw_hand(draw, hx, hy, pose="open"):
    hr = 0.065 * W
    palm = []
    for i in range(20):
        a = 2 * math.pi * i / 20
        palm.append((hx + hr * math.cos(a), hy + hr * 0.85 * math.sin(a)))
    draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(palm, 1.06)], fill=INK)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in palm], fill=SKIN)
    # simple mitten fingers
    if pose == "open":
        for k in range(3):
            fx = hx - 0.05*W + k*0.05*W
            fy = hy - 0.10*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.035*W)*SCALE, (fy+0.13*W)*SCALE],
                                    radius=int(0.017*W*SCALE), fill=SKIN, outline=INK, width=int(1.4*SCALE))
    elif pose == "grip":
        for k in range(3):
            fx = hx - 0.045*W + k*0.045*W
            fy = hy - 0.06*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.03*W)*SCALE, (fy+0.09*W)*SCALE],
                                    radius=int(0.015*W*SCALE), fill=SKIN, outline=INK, width=int(1.4*SCALE))
    elif pose == "point":
        draw.rounded_rectangle([(hx-0.018*W)*SCALE, (hy-0.20*W)*SCALE, (hx+0.018*W)*SCALE, (hy+0.02*W)*SCALE],
                                radius=int(0.012*W*SCALE), fill=SKIN, outline=INK, width=int(1.4*SCALE))
        for k in range(2):
            fx = hx + 0.03*W + k*0.03*W
            fy = hy - 0.05*W
            draw.rounded_rectangle([fx*SCALE, fy*SCALE, (fx+0.025*W)*SCALE, (fy+0.08*W)*SCALE],
                                    radius=int(0.012*W*SCALE), fill=SKIN, outline=INK, width=int(1.3*SCALE))


def draw_foot(draw, fx, fy):
    pts = [(fx-0.13*W, fy-0.04*W), (fx+0.19*W, fy-0.04*W), (fx+0.21*W, fy+0.07*W),
           (fx-0.11*W, fy+0.09*W)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(pts, 1.03)], fill=INK)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in pts], fill=(75, 65, 80, 255))


def draw_character(draw, pose):
    cx = CANVAS[0] / 2
    feet_y = 870
    head_cy = 350
    neck_y = head_cy + H * 0.46
    torso_top_y = neck_y + 6
    torso_bot_y = neck_y + 1.32 * H
    shoulder_y = torso_top_y + 0.10 * H
    shoulder_off = 0.30 * W
    hip_y = torso_bot_y - 0.12 * H
    hip_off = 0.28 * W

    ls = (cx - shoulder_off, shoulder_y)
    rs = (cx + shoulder_off, shoulder_y)
    lh = (cx - hip_off, hip_y)
    rh = (cx + hip_off, hip_y)

    # contact shadow
    draw.ellipse([(cx-0.62*W)*SCALE, (feet_y-0.08*W)*SCALE, (cx+0.62*W)*SCALE, (feet_y+0.16*W)*SCALE],
                 fill=(20, 15, 30, 120))

    ua = 0.055 * W
    # legs
    if pose == "neutral":
        lk = (lh[0] - 0.05*W, lh[1] + 0.95*H)
        lf = (lh[0] - 0.08*W, lh[1] + 1.95*H)
        rk = (rh[0] + 0.05*W, rh[1] + 0.95*H)
        rf = (rh[0] + 0.08*W, rh[1] + 1.95*H)
    elif pose == "bend90":
        lk = (lh[0], lh[1] + 0.95*H)
        lf = (lh[0] + 0.95*H, lh[1] + 0.95*H)
        rk = (rh[0], rh[1] + 0.95*H)
        rf = (rh[0] - 0.95*H, rh[1] + 0.95*H)
    elif pose == "stride":
        lk = (lh[0] - 0.06*W, lh[1] + 0.85*H)
        lf = (lh[0] - 0.32*W, lh[1] + 1.9*H)
        rk = (rh[0] + 0.06*W, rh[1] + 0.85*H)
        rf = (rh[0] + 0.32*W, rh[1] + 1.9*H)
    elif pose == "reach":
        lk = (lh[0] - 0.10*W, lh[1] + 0.9*H)
        lf = (lh[0] - 0.25*W, lh[1] + 1.95*H)
        rk = (rh[0] + 0.05*W, rh[1] + 0.9*H)
        rf = (rh[0] + 0.10*W, rh[1] + 1.95*H)
    else:
        lk, lf, rk, rf = (lh[0], lh[1]+0.95*H), (lh[0], lh[1]+1.95*H), (rh[0], rh[1]+0.95*H), (rh[0], rh[1]+1.95*H)

    # left leg
    poly = limb_poly(lh, lk, lf, 0.065*W, 0.055*W, 0.05*W)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in poly], fill=PANTS)
    draw_ink_outline(draw, poly, (lh[0]+lf[0])/2, (lh[1]+lf[1])/2, 0.06*W, 1.0*H)
    draw_foot(draw, lf[0], lf[1])
    # right leg
    poly = limb_poly(rh, rk, rf, 0.065*W, 0.055*W, 0.05*W)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in poly], fill=PANTS)
    draw_ink_outline(draw, poly, (rh[0]+rf[0])/2, (rh[1]+rf[1])/2, 0.06*W, 1.0*H)
    draw_foot(draw, rf[0], rf[1])

    # torso
    draw_torso(draw, cx, torso_top_y, torso_bot_y)

    # neck connector
    neck_pts = [(cx-0.11*W, neck_y-0.04*W), (cx+0.11*W, neck_y-0.04*W),
                (cx+0.16*W, torso_top_y+0.08*W), (cx-0.16*W, torso_top_y+0.08*W)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in neck_pts], fill=SKIN)
    draw_ink_outline(draw, neck_pts, cx, neck_y, 0.2*W, 0.1*W)

    # arms
    if pose == "neutral":
        le = (ls[0] - 0.08*W, ls[1] + 0.9*H)
        lh_ = (ls[0] - 0.15*W, ls[1] + 1.8*H)
        re = (rs[0] + 0.08*W, rs[1] + 0.9*H)
        rh_ = (rs[0] + 0.15*W, rs[1] + 1.8*H)
    elif pose == "bend90":
        le = (ls[0], ls[1] + 0.9*H)
        lh_ = (ls[0] + 0.9*H, ls[1] + 0.9*H)
        re = (rs[0], rs[1] + 0.9*H)
        rh_ = (rs[0] - 0.9*H, rs[1] + 0.9*H)
    elif pose == "stride":
        le = (ls[0] - 0.04*W, ls[1] + 0.85*H)
        lh_ = (ls[0] - 0.10*W, ls[1] + 1.75*H)
        re = (rs[0] + 0.18*W, rs[1] + 0.6*H)
        rh_ = (rs[0] + 0.45*W, rs[1] + 1.4*H)
    elif pose == "reach":
        le = (ls[0] - 0.04*W, ls[1] + 0.9*H)
        lh_ = (ls[0] - 0.10*W, ls[1] + 1.8*H)
        re = (rs[0] + 0.05*W, rs[1] - 0.5*H)
        rh_ = (rs[0] + 0.05*W, rs[1] - 1.35*H)
    else:
        le, lh_, re, rh_ = (ls[0], ls[1]+0.9*H), (ls[0], ls[1]+1.8*H), (rs[0], rs[1]+0.9*H), (rs[0], rs[1]+1.8*H)

    for (s, e, hpt) in [(ls, le, lh_), (rs, re, rh_)]:
        poly = limb_poly(s, e, hpt, 0.055*W, 0.048*W, 0.04*W)
        draw.polygon([(x*SCALE, y*SCALE) for x, y in poly], fill=BODY)
        draw_ink_outline(draw, poly, (s[0]+hpt[0])/2, (s[1]+hpt[1])/2, 0.05*W, 0.8*H)
        hp = "open"
        if pose == "reach" and hpt is rh_:
            hp = "grip"
        draw_hand(draw, hpt[0], hpt[1], hp)

    if pose == "reach":
        px, py = rh_[0], rh_[1] - 0.04*W
        prop_pts = [(px-0.10*W, py-0.07*W), (px+0.10*W, py-0.07*W), (px+0.10*W, py+0.07*W), (px-0.10*W, py+0.07*W)]
        draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(prop_pts, 1.04)], fill=INK)
        draw.polygon([(x*SCALE, y*SCALE) for x, y in prop_pts], fill=PROP)

    # head
    expr = "neutral"
    if pose == "reach":
        expr = "smile"
    draw_head(draw, cx, head_cy, expr)

    # topknot (black hair bun) with yellow hairpin + green bead
    tk_cy = head_cy - H * 0.44
    tk_pts = []
    for i in range(32):
        a = 2 * math.pi * i / 32
        tk_pts.append((cx + (W * 0.22) * math.cos(a), tk_cy + (H * 0.16) * math.sin(a)))
    draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(tk_pts, 1.05)], fill=INK)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in tk_pts], fill=(75, 55, 45, 255))
    # hairpin (yellow stick through bun)
    hp_y = tk_cy
    hp = [(cx - 0.30*W, hp_y - 0.025*W), (cx + 0.30*W, hp_y - 0.025*W),
          (cx + 0.30*W, hp_y + 0.025*W), (cx - 0.30*W, hp_y + 0.025*W)]
    draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(hp, 1.04)], fill=INK)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in hp], fill=(200, 160, 80, 255))
    # green bead at pin end
    bead_cx = cx + 0.30*W
    bead_cy = hp_y
    br = 0.045 * W
    bead = []
    for i in range(20):
        a = 2 * math.pi * i / 20
        bead.append((bead_cx + br*math.cos(a), bead_cy + br*math.sin(a)))
    draw.polygon([(x*SCALE, y*SCALE) for x, y in inflate(bead, 1.06)], fill=INK)
    draw.polygon([(x*SCALE, y*SCALE) for x, y in bead], fill=(90, 170, 120, 255))


def render_pose(pose):
    img = new_canvas()
    draw = ImageDraw.Draw(img)
    draw_character(draw, pose)
    return down(img)


def generate_parts():
    # head part
    full = new_canvas()
    dd = ImageDraw.Draw(full)
    draw_head(dd, CANVAS[0]/2, 360, "neutral")
    box = (int((CANVAS[0]/2 - W*0.6)*SCALE), int((360 - H*0.6)*SCALE),
           int((CANVAS[0]/2 + W*0.6)*SCALE), int((360 + H*0.6)*SCALE))
    full.crop(box).resize((240, 240), Image.LANCZOS).save(ASSETS / "head.png")

    # torso part
    full = new_canvas()
    dd = ImageDraw.Draw(full)
    draw_torso(dd, CANVAS[0]/2, 360 + H*0.46 + 4, 360 + H*0.46 + 1.35*H)
    box = (int((CANVAS[0]/2 - W*0.6)*SCALE), int((360 + H*0.4)*SCALE),
           int((CANVAS[0]/2 + W*0.6)*SCALE), int((360 + H*1.9)*SCALE))
    full.crop(box).resize((240, 300), Image.LANCZOS).save(ASSETS / "torso.png")

    def make_limb_part(length_px, thick, fname):
        w = int(thick * 4 + 40)
        h = int(length_px + 40)
        c = Image.new("RGBA", (w*SCALE, h*SCALE), (0, 0, 0, 0))
        d = ImageDraw.Draw(c)
        x0 = w*SCALE//2
        y0 = 20*SCALE
        y1 = y0 + length_px*SCALE
        poly = [(x0 - thick*SCALE/2, y0), (x0 + thick*SCALE/2, y0),
                (x0 + thick*SCALE/3, y1), (x0 - thick*SCALE/3, y1)]
        d.polygon([(x*SCALE if False else x, y) for x, y in inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.03)], fill=INK) if False else None
        inkp = inflate([(p[0]/SCALE, p[1]/SCALE) for p in poly], 1.03)
        inkp = [(x*SCALE, y*SCALE) for x, y in inkp]
        d.polygon(inkp, fill=INK)
        d.polygon(poly, fill=BODY)
        c.resize((w, h), Image.LANCZOS).save(ASSETS / fname)

    make_limb_part(0.9*H, 0.055*W, "upper_arm.png")
    make_limb_part(0.85*H, 0.048*W, "forearm.png")
    make_limb_part(1.0*H, 0.065*W, "thigh.png")
    make_limb_part(1.0*H, 0.055*W, "shin.png")

    for hp in ("open", "grip", "point"):
        full = new_canvas(120, 120)
        dd = ImageDraw.Draw(full)
        draw_hand(dd, 60, 60, hp)
        full.resize((120, 120), Image.LANCZOS).save(ASSETS / f"hand_{hp}.png")

    for expr in ("neutral", "blink", "talk", "smile"):
        full = new_canvas(240, 240)
        dd = ImageDraw.Draw(full)
        draw_head(dd, 120, 120, expr)
        full.resize((240, 240), Image.LANCZOS).save(ASSETS / f"face_{expr}.png")


def main():
    poses = [("neutral", "Pose1_Neutral"), ("bend90", "Pose2_Bend90"),
             ("stride", "Pose3_Stride"), ("reach", "Pose4_Reach")]
    imgs = [render_pose(p) for p, _ in poses]
    strip = Image.new("RGBA", (CANVAS[0]*4, CANVAS[1]), (0, 0, 0, 0))
    for i, im in enumerate(imgs):
        strip.paste(im, (i*CANVAS[0], 0), im)
    strip.save(ASSETS / "mother_chod_4pose_sheet.png")
    for p, name in poses:
        render_pose(p).save(ASSETS / f"{name}.png")

    generate_parts()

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
        "bones": ["root", "pelvis", "spine", "neck", "head",
                  "l_upper_arm", "l_forearm", "l_hand",
                  "r_upper_arm", "r_forearm", "r_hand",
                  "l_thigh", "l_shin", "l_foot",
                  "r_thigh", "r_shin", "r_foot"],
        "character_name": "Mother Chod",
        "poses": ["Pose1_Neutral", "Pose2_Bend90", "Pose3_Stride", "Pose4_Reach"],
        "prop_socket": "r_hand",
        "face_layers": ["face_neutral", "face_blink", "face_talk", "face_smile"],
    }
    (ASSETS / "rig_manifest.json").write_text(json.dumps(manifest, indent=2))
    print("Generated:", ASSETS)


if __name__ == "__main__":
    main()
