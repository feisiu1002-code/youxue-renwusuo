#!/usr/bin/env python3
"""Generate original 導覽卡 image targets for MindAR across 同根同心 routes."""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1024, 1360
SANS_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SANS_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
SERIF_BOLD = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
HK = 4

INK = (18, 42, 44)
DEEP = (15, 36, 40)
FIELD = (27, 63, 68)
FIELD2 = (22, 52, 56)
MOSS = (49, 92, 69)
MOSS_DARK = (36, 73, 54)
TEAL = (62, 122, 116)
SLATE = (90, 130, 138)
MIST = (199, 212, 214)
PAPER = (244, 247, 247)
FOG = (215, 230, 230)
LINE = (183, 205, 200)
SOFT = (158, 184, 184)

# Target orders and visit labels come from game-data export (no invented stops).
STOPS_PATH = Path("/workspace/ar-all-qa/refs/stops.json")
TARGET_ORDERS = {
}

def font(path, size, index=HK):
    return ImageFont.truetype(path, size=size, index=index)

def wrap_text(draw, text, fnt, max_width):
    lines, current = [], ""
    for ch in text:
        trial = current + ch
        if draw.textlength(trial, font=fnt) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = ch
    if current:
        lines.append(current)
    return lines or [text]

def rounded_rect(draw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)

def seed_u32(slug: str) -> int:
    h = 2166136261
    for ch in slug:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h

def seed_points(slug, n, x0, y0, x1, y1):
    pts = []
    h = seed_u32(slug)
    for i in range(n):
        h = (h * 1103515245 + 12345 + i * 9973) & 0x7FFFFFFF
        x = x0 + (h % 10000) / 10000 * (x1 - x0)
        h = (h * 1103515245 + 12345) & 0x7FFFFFFF
        y = y0 + (h % 10000) / 10000 * (y1 - y0)
        pts.append((x, y))
    return pts

def draw_constellation(draw, slug, box, color, extra=8):
    x0, y0, x1, y1 = box
    pts = seed_points(slug, 18 + extra, x0, y0, x1, y1)
    for i, (x, y) in enumerate(pts):
        r = 3 + (i % 4)
        draw.ellipse((x - r, y - r, x + r, y + r), fill=color)
        if i > 0:
            x2, y2 = pts[i - 1]
            if abs(x - x2) + abs(y - y2) < 280:
                draw.line((x, y, x2, y2), fill=color, width=1)
        if i > 2:
            x2, y2 = pts[i - 3]
            if abs(x - x2) + abs(y - y2) < 220:
                draw.line((x, y, x2, y2), fill=color, width=1)

def emblem_frame(draw, box, accent):
    x0, y0, x1, y1 = box
    rounded_rect(draw, box, 28, fill=DEEP, outline=accent, width=4)
    rounded_rect(draw, (x0 + 14, y0 + 14, x1 - 14, y1 - 14), 20, outline=LINE, width=2)
    tick, w = 28, 4
    for (x, y, dx, dy) in (
        (x0 + 28, y0 + 28, 1, 1),
        (x1 - 28, y0 + 28, -1, 1),
        (x0 + 28, y1 - 28, 1, -1),
        (x1 - 28, y1 - 28, -1, -1),
    ):
        draw.line((x, y, x + dx * tick, y), fill=accent, width=w)
        draw.line((x, y, x, y + dy * tick), fill=accent, width=w)


# ---------------------------------------------------------------------------
# 參訪點主題線稿（原創幾何線稿，非相片、非第三方圖）
# 座標以 inner 框的中心為原點，單位約等於像素；所有線條由 clip 限制在圖框內。
# ---------------------------------------------------------------------------

def _P(k, x, y):
    return (k.ox + x, k.oy + y)

class K:
    def __init__(self, d, inner):
        self.d = d
        self.ox = (inner[0] + inner[2]) / 2
        self.oy = (inner[1] + inner[3]) / 2

def line(k, pts, fill=FOG, width=4):
    k.d.line([_P(k, x, y) for x, y in pts], fill=fill, width=width, joint="curve")

def poly(k, pts, outline=FOG, fill=None, width=4):
    k.d.polygon([_P(k, x, y) for x, y in pts], outline=outline, fill=fill, width=width)

def rect(k, x0, y0, x1, y1, outline=FOG, fill=None, width=4):
    a = _P(k, min(x0, x1), min(y0, y1)); b = _P(k, max(x0, x1), max(y0, y1))
    k.d.rectangle((a[0], a[1], b[0], b[1]), outline=outline, fill=fill, width=width)

def rrect(k, x0, y0, x1, y1, r=10, outline=FOG, fill=None, width=4):
    a = _P(k, min(x0, x1), min(y0, y1)); b = _P(k, max(x0, x1), max(y0, y1))
    k.d.rounded_rectangle((a[0], a[1], b[0], b[1]), radius=r, outline=outline, fill=fill, width=width)

def ell(k, x0, y0, x1, y1, outline=FOG, fill=None, width=4):
    a = _P(k, min(x0, x1), min(y0, y1)); b = _P(k, max(x0, x1), max(y0, y1))
    k.d.ellipse((a[0], a[1], b[0], b[1]), outline=outline, fill=fill, width=width)

def circ(k, cx, cy, r, outline=FOG, fill=None, width=4):
    ell(k, cx - r, cy - r, cx + r, cy + r, outline, fill, width)

def arc(k, x0, y0, x1, y1, a0, a1, fill=FOG, width=4):
    a = _P(k, x0, y0); b = _P(k, x1, y1)
    k.d.arc((a[0], a[1], b[0], b[1]), a0, a1, fill=fill, width=width)

def pie(k, x0, y0, x1, y1, a0, a1, outline=FOG, fill=None, width=4):
    a = _P(k, x0, y0); b = _P(k, x1, y1)
    k.d.pieslice((a[0], a[1], b[0], b[1]), a0, a1, outline=outline, fill=fill, width=width)

def dot(k, x, y, r=5, fill=MIST):
    circ(k, x, y, r, outline=None, fill=fill)

def text(k, x, y, s, size=40, fill=MIST, fnt=None):
    f = font(fnt or SERIF_BOLD, size)
    p = _P(k, x, y)
    k.d.text(p, s, font=f, fill=fill, anchor="mm")

# ---- shared parts -----------------------------------------------------------

def roof(k, cx, base, w, h, color=FOG, width=5, upturn=22, fill=FIELD2):
    """中式屋頂側影：兩端起翹。"""
    left, right = cx - w / 2, cx + w / 2
    pts = [(left, base - upturn)]
    for i in range(1, 21):
        t = i / 20
        x = left + t * w
        # sag curve from ridge to eaves
        y = base - h + (h - upturn * 0.2) * (abs(t - 0.5) * 2) ** 1.6
        pts.append((x, y))
    pts.append((right, base - upturn))
    pts.append((right - 10, base))
    pts.append((left + 10, base))
    poly(k, pts, outline=color, fill=fill, width=width)
    line(k, [(cx - w * 0.28, base - h + 2), (cx + w * 0.28, base - h + 2)], fill=color, width=width)

def dome(k, cx, base, w, h, color=FOG, width=5, fill=FIELD2):
    pie(k, cx - w / 2, base - h, cx + w / 2, base + h, 180, 360, outline=color, fill=fill, width=width)

def columns(k, xs, top, bottom, color=LINE, width=5):
    for x in xs:
        line(k, [(x, top), (x, bottom)], fill=color, width=width)

def steps(k, cx, top, w, n=3, h=14, color=LINE):
    for i in range(n):
        ww = w + i * 36
        rect(k, cx - ww / 2, top + i * h, cx + ww / 2, top + (i + 1) * h, outline=color, width=3)

def ground(k, y, color=SLATE, x0=-370, x1=370):
    line(k, [(x0, y), (x1, y)], fill=color, width=4)

def waves(k, y, x0=-360, x1=360, n=2, amp=10, color=LINE, width=3, gap=26):
    for j in range(n):
        pts = []
        x = x0
        while x <= x1:
            pts.append((x, y + j * gap + math.sin((x - x0) / 30) * amp))
            x += 8
        line(k, pts, fill=color, width=width)

def tree(k, x, base, h=150, r=55, color=LINE, fill=MOSS_DARK):
    line(k, [(x, base), (x, base - h * 0.45)], fill=MIST, width=7)
    circ(k, x, base - h * 0.45 - r * 0.7, r, outline=color, fill=fill, width=4)
    circ(k, x - r * 0.7, base - h * 0.35 - r * 0.2, r * 0.65, outline=color, fill=fill, width=3)
    circ(k, x + r * 0.7, base - h * 0.35 - r * 0.2, r * 0.65, outline=color, fill=fill, width=3)

def pine(k, x, base, h=170, w=110, color=LINE, fill=MOSS_DARK):
    line(k, [(x, base), (x, base - h * 0.2)], fill=MIST, width=7)
    for i in range(3):
        top = base - h + i * h * 0.24
        ww = w * (0.55 + i * 0.22)
        bot = top + h * 0.34
        poly(k, [(x, top), (x + ww / 2, bot), (x - ww / 2, bot)], outline=color, fill=fill, width=4)

def leaf(k, x, y, L=90, W=40, ang=-60, color=LINE, fill=MOSS_DARK):
    a = math.radians(ang)
    dx, dy = math.cos(a), math.sin(a)
    nx, ny = -dy, dx
    pts = []
    for i in range(21):
        t = i / 20
        s = math.sin(math.pi * t) * W / 2
        pts.append((x + dx * L * t + nx * s, y + dy * L * t + ny * s))
    for i in range(20, -1, -1):
        t = i / 20
        s = math.sin(math.pi * t) * W / 2
        pts.append((x + dx * L * t - nx * s, y + dy * L * t - ny * s))
    poly(k, pts, outline=color, fill=fill, width=3)
    line(k, [(x, y), (x + dx * L, y + dy * L)], fill=MIST, width=2)

def sun(k, cx, cy, r=48, rays=12, color=FOG):
    circ(k, cx, cy, r, outline=color, width=5)
    for i in range(rays):
        a = math.radians(i * 360 / rays)
        line(k, [(cx + math.cos(a) * (r + 12), cy + math.sin(a) * (r + 12)),
                 (cx + math.cos(a) * (r + 34), cy + math.sin(a) * (r + 34))], fill=color, width=4)

def mountains(k, peaks, base, color=FOG, fill=MOSS_DARK, width=5):
    pts = [(peaks[0][0] - 40, base)]
    for i, (x, y) in enumerate(peaks):
        pts.append((x, y))
        if i < len(peaks) - 1:
            nx = (x + peaks[i + 1][0]) / 2
            pts.append((nx, max(y, peaks[i + 1][1]) + 60))
    pts.append((peaks[-1][0] + 40, base))
    poly(k, pts, outline=color, fill=fill, width=width)

def reed(k, x, base, h=150, lean=10, color=LINE):
    line(k, [(x, base), (x + lean, base - h)], fill=color, width=3)
    ell(k, x + lean - 8, base - h - 34, x + lean + 8, base - h + 4, outline=MIST, fill=MOSS, width=2)

def lotus(k, cx, cy, s=1.0, color=FOG):
    # lily pad
    pie(k, cx - 120 * s, cy - 40 * s, cx + 120 * s, cy + 40 * s, 20, 340, outline=LINE, fill=MOSS_DARK, width=3)
    # petals
    for ang in (-60, -30, 0, 30, 60):
        a = math.radians(ang - 90)
        tipx, tipy = cx + math.cos(a) * 110 * s, cy - 20 * s + math.sin(a) * 110 * s
        poly(k, [(cx - 16 * s, cy - 10 * s), (tipx, tipy), (cx + 16 * s, cy - 10 * s)], outline=color, width=3)
    ell(k, cx - 22 * s, cy - 30 * s, cx + 22 * s, cy - 8 * s, outline=MIST, fill=MOSS, width=2)

def school_building(k, cx, base, w=420, h=210, floors=2, color=FOG):
    rect(k, cx - w / 2, base - h, cx + w / 2, base, outline=color, fill=FIELD2, width=5)
    # central pediment
    poly(k, [(cx - 90, base - h), (cx, base - h - 60), (cx + 90, base - h)], outline=color, fill=FIELD2, width=4)
    cols = 5
    for f in range(floors):
        for c in range(cols):
            if f == 0 and c == cols // 2:
                continue
            wx = cx - w / 2 + 26 + c * (w - 52) / cols
            wy = base - h + 22 + f * (h - 30) / floors
            rect(k, wx, wy, wx + (w - 52) / cols - 18, wy + (h - 30) / floors - 22, outline=LINE, width=3)
    rect(k, cx - 26, base - 70, cx + 26, base, outline=MIST, fill=MOSS_DARK, width=3)
    line(k, [(cx, base - h - 60), (cx, base - h - 120)], fill=MIST, width=3)
    poly(k, [(cx, base - h - 120), (cx + 50, base - h - 106), (cx, base - h - 92)], outline=FOG, fill=MOSS, width=2)

def open_book(k, cx, cy, w=260, h=90, color=FOG):
    poly(k, [(cx, cy - 10), (cx - w / 2, cy - 30), (cx - w / 2, cy + h - 30), (cx, cy + h)], outline=color, fill=FIELD2, width=4)
    poly(k, [(cx, cy - 10), (cx + w / 2, cy - 30), (cx + w / 2, cy + h - 30), (cx, cy + h)], outline=color, fill=FIELD2, width=4)
    for i in range(3):
        line(k, [(cx - w / 2 + 22, cy - 8 + i * 22), (cx - 20, cy + 4 + i * 22)], fill=LINE, width=2)
        line(k, [(cx + 20, cy + 4 + i * 22), (cx + w / 2 - 22, cy - 8 + i * 22)], fill=LINE, width=2)

def pot(k, cx, base, w=150, h=170, color=FOG, fill=FIELD2, neck=0.55):
    pts = [(cx - w * neck / 2, base - h), (cx - w * neck / 2 - 8, base - h + 18),
           (cx - w / 2, base - h * 0.55), (cx - w * 0.38, base),
           (cx + w * 0.38, base), (cx + w / 2, base - h * 0.55),
           (cx + w * neck / 2 + 8, base - h + 18), (cx + w * neck / 2, base - h)]
    poly(k, pts, outline=color, fill=fill, width=4)
    ell(k, cx - w * neck / 2, base - h - 8, cx + w * neck / 2, base - h + 8, outline=color, width=3)

def kiln_dome(k, cx, base, w=300, h=190, color=FOG):
    pie(k, cx - w / 2, base - h, cx + w / 2, base + h * 0.6, 180, 360, outline=color, fill=FIELD2, width=5)
    # brick courses
    for i, yy in enumerate(range(int(base - h * 0.75), int(base - 10), 34)):
        half = (w / 2) * math.sqrt(max(0, 1 - ((base - yy) / (h * 0.8)) ** 2)) * 0.92
        line(k, [(cx - half, yy), (cx + half, yy)], fill=SLATE, width=2)
    rect(k, cx - 40, base - 80, cx + 40, base, outline=MIST, fill=INK, width=4)
    arc(k, cx - 40, base - 120, cx + 40, base - 40, 180, 360, fill=MIST, width=4)

def smoke(k, x, y, color=SLATE):
    for i in range(3):
        pts = []
        for t in range(0, 90, 6):
            pts.append((x + i * 34 + math.sin(t / 14) * 10, y - t))
        line(k, pts, fill=color, width=3)

def fan_shape(k, cx, cy, r=250, a0=205, a1=335, ribs=9, color=FOG):
    pie(k, cx - r, cy - r, cx + r, cy + r, a0, a1, outline=color, fill=FIELD2, width=5)
    pie(k, cx - r * 0.35, cy - r * 0.35, cx + r * 0.35, cy + r * 0.35, a0, a1, outline=LINE, fill=FIELD2, width=3)
    for i in range(ribs + 1):
        a = math.radians(a0 + (a1 - a0) * i / ribs)
        line(k, [(cx + math.cos(a) * r * 0.35, cy + math.sin(a) * r * 0.35),
                 (cx + math.cos(a) * r, cy + math.sin(a) * r)], fill=LINE, width=2)

def opera_mask(k, cx, cy, w=230, h=290, color=FOG):
    pts = []
    for i in range(41):
        t = i / 40
        a = math.pi * t
        pts.append((cx - math.cos(a) * w / 2 * (1 - 0.25 * t), cy - h * 0.45 + math.sin(a) * 0 + t * h * 0.9))
    # simpler: rounded shield
    pts = [(cx - w / 2, cy - h * 0.35)]
    for i in range(21):
        a = math.pi + math.pi * i / 20
        pts.append((cx + math.cos(a) * w / 2, cy - h * 0.35 + math.sin(a) * h * 0.18))
    pts += [(cx + w * 0.42, cy + h * 0.2), (cx, cy + h * 0.5), (cx - w * 0.42, cy + h * 0.2)]
    poly(k, pts, outline=color, fill=FIELD2, width=5)
    # eyes
    for s in (-1, 1):
        arc(k, cx + s * 52 - 34, cy - h * 0.2, cx + s * 52 + 34, cy + h * 0.02, 190, 350, fill=MIST, width=5)
    # forehead motif
    circ(k, cx, cy - h * 0.3, 16, outline=LINE, width=3)
    arc(k, cx - 40, cy + h * 0.1, cx + 40, cy + h * 0.3, 20, 160, fill=MIST, width=4)

def crescent(k, cx, cy, r=50, color=FOG):
    circ(k, cx, cy, r, outline=color, width=4)
    circ(k, cx + r * 0.38, cy - r * 0.2, r * 0.82, outline=None, fill=DEEP, width=1)
    arc(k, cx - r, cy - r, cx + r, cy + r, 60, 300, fill=color, width=4)

def star5(k, cx, cy, r=40, color=FOG, fill=None, width=4):
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    poly(k, pts, outline=color, fill=fill, width=width)

def frame_picture(k, x0, y0, x1, y1, color=FOG):
    rect(k, x0, y0, x1, y1, outline=color, fill=FIELD2, width=6)
    rect(k, x0 + 14, y0 + 14, x1 - 14, y1 - 14, outline=LINE, width=2)

def junk(k, cx, base, s=1.0, sails=2, color=FOG):
    # hull
    poly(k, [(cx - 200 * s, base - 50 * s), (cx + 210 * s, base - 60 * s), (cx + 160 * s, base + 10 * s),
             (cx - 160 * s, base + 10 * s)], outline=color, fill=FIELD2, width=5)
    xs = [-70, 80][:sails] if sails == 2 else [0]
    for i, mx in enumerate(xs):
        mx *= s
        top = base - (300 - i * 30) * s
        line(k, [(cx + mx, base - 50 * s), (cx + mx, top)], fill=MIST, width=5)
        sail = [(cx + mx + 8 * s, top + 10 * s), (cx + mx + 120 * s, top + 60 * s),
                (cx + mx + 120 * s, base - 90 * s), (cx + mx + 8 * s, base - 80 * s)]
        poly(k, sail, outline=color, fill=MOSS_DARK, width=4)
        for b in range(1, 4):
            yy = top + 10 * s + b * 45 * s
            line(k, [(cx + mx + 8 * s, yy), (cx + mx + 120 * s, yy + 8 * s)], fill=LINE, width=2)

def bridge_arches(k, x0, x1, deck, n=3, color=FOG):
    line(k, [(x0, deck), (x1, deck)], fill=color, width=6)
    line(k, [(x0, deck + 22), (x1, deck + 22)], fill=LINE, width=3)
    span = (x1 - x0) / n
    for i in range(n):
        ax = x0 + i * span
        arc(k, ax + 10, deck + 22, ax + span - 10, deck + 22 + span * 0.9, 180, 360, fill=color, width=5)
    for i in range(0, int(x1 - x0), 40):
        line(k, [(x0 + i, deck - 26), (x0 + i, deck)], fill=LINE, width=3)
    line(k, [(x0, deck - 26), (x1, deck - 26)], fill=LINE, width=3)

def flower(k, cx, cy, r=34, petals=5, color=FOG, fill=MOSS):
    for i in range(petals):
        a = math.radians(-90 + i * 360 / petals)
        circ(k, cx + math.cos(a) * r * 0.8, cy + math.sin(a) * r * 0.8, r * 0.55, outline=color, fill=fill, width=3)
    circ(k, cx, cy, r * 0.35, outline=MIST, fill=FIELD2, width=2)

def arrow_cycle(k, cx, cy, r=120, color=FOG):
    for start in (200, 20):
        arc(k, cx - r, cy - r, cx + r, cy + r, start, start + 120, fill=color, width=8)
        a = math.radians(start + 120)
        ex, ey = cx + math.cos(a) * r, cy + math.sin(a) * r
        t = a + math.pi / 2
        poly(k, [(ex + math.cos(t) * 26, ey + math.sin(t) * 26),
                 (ex + math.cos(a) * 20, ey + math.sin(a) * 20),
                 (ex - math.cos(a) * 20, ey - math.sin(a) * 20)], outline=color, fill=color, width=2)

def turtle(k, cx, cy, s=1.0, color=FOG):
    # side view of a sea turtle on the beach
    # shell dome
    pie(k, cx - 140 * s, cy - 120 * s, cx + 120 * s, cy + 60 * s, 180, 360, outline=color, fill=MOSS_DARK, width=5)
    line(k, [(cx - 150 * s, cy - 28 * s), (cx + 130 * s, cy - 28 * s)], fill=color, width=4)
    # scute pattern
    for i in range(-2, 3):
        x = cx + i * 48 * s
        line(k, [(x, cy - 30 * s), (x + i * 8 * s, cy - 30 * s - (70 - abs(i) * 18) * s)], fill=LINE, width=2)
    line(k, [(cx - 110 * s, cy - 70 * s), (cx + 95 * s, cy - 70 * s)], fill=LINE, width=2)
    # head
    ell(k, cx + 120 * s, cy - 70 * s, cx + 215 * s, cy - 5 * s, outline=color, fill=MOSS_DARK, width=4)
    dot(k, cx + 185 * s, cy - 45 * s, 5 * s, fill=MIST)
    # neck
    poly(k, [(cx + 110 * s, cy - 40 * s), (cx + 135 * s, cy - 62 * s), (cx + 140 * s, cy - 10 * s), (cx + 105 * s, cy - 5 * s)], outline=color, fill=MOSS_DARK, width=3)
    # front flipper
    poly(k, [(cx + 40 * s, cy - 20 * s), (cx + 120 * s, cy + 60 * s), (cx + 80 * s, cy + 75 * s), (cx + 10 * s, cy - 5 * s)], outline=color, fill=MOSS, width=4)
    # rear flipper
    poly(k, [(cx - 120 * s, cy - 20 * s), (cx - 190 * s, cy + 30 * s), (cx - 170 * s, cy + 50 * s), (cx - 100 * s, cy - 5 * s)], outline=color, fill=MOSS, width=4)
    # tail
    poly(k, [(cx - 140 * s, cy - 25 * s), (cx - 175 * s, cy - 20 * s), (cx - 138 * s, cy - 8 * s)], outline=color, fill=MOSS_DARK, width=3)

def cannon(k, cx, base, color=FOG):
    # barrel angled up
    poly(k, [(cx - 170, base - 40), (cx + 150, base - 150), (cx + 175, base - 95), (cx - 150, base + 10)],
         outline=color, fill=FIELD2, width=5)
    ell(k, cx + 140, base - 150, cx + 186, base - 92, outline=MIST, width=4)
    # carriage
    poly(k, [(cx - 190, base + 10), (cx + 60, base - 10), (cx + 40, base + 50), (cx - 170, base + 60)], outline=LINE, fill=MOSS_DARK, width=4)
    circ(k, cx - 90, base + 70, 46, outline=color, fill=FIELD2, width=5)
    circ(k, cx - 90, base + 70, 12, outline=LINE, width=3)
    for i in range(6):
        a = math.radians(i * 60)
        line(k, [(cx - 90 + math.cos(a) * 12, base + 70 + math.sin(a) * 12), (cx - 90 + math.cos(a) * 44, base + 70 + math.sin(a) * 44)], fill=LINE, width=2)

def fort_wall(k, x0, x1, top, base, color=FOG):
    rect(k, x0, top, x1, base, outline=color, fill=FIELD2, width=5)
    x = x0
    while x < x1 - 10:
        rect(k, x, top - 26, x + 34, top, outline=color, fill=FIELD2, width=4)
        x += 64
    for yy in range(int(top + 40), int(base), 40):
        line(k, [(x0, yy), (x1, yy)], fill=SLATE, width=2)

def easel(k, cx, base, color=FOG):
    line(k, [(cx - 110, base), (cx, base - 330)], fill=LINE, width=6)
    line(k, [(cx + 110, base), (cx, base - 330)], fill=LINE, width=6)
    line(k, [(cx, base), (cx, base - 150)], fill=LINE, width=5)
    rect(k, cx - 140, base - 310, cx + 140, base - 110, outline=color, fill=FIELD2, width=6)
    mountains(k, [(cx - 90, base - 200), (cx - 20, base - 260), (cx + 70, base - 190)], base - 140, color=LINE, fill=MOSS_DARK, width=3)
    circ(k, cx + 80, base - 270, 18, outline=MIST, width=3)
    line(k, [(cx - 140, base - 110), (cx + 140, base - 110)], fill=MIST, width=8)

def palette(k, cx, cy, s=1.0, color=FOG):
    ell(k, cx - 150 * s, cy - 100 * s, cx + 150 * s, cy + 100 * s, outline=color, fill=FIELD2, width=5)
    ell(k, cx + 40 * s, cy + 10 * s, cx + 100 * s, cy + 60 * s, outline=LINE, fill=DEEP, width=3)
    for i, (dx, dy) in enumerate([(-90, -30), (-40, -60), (30, -60), (-100, 30), (-40, 50)]):
        circ(k, cx + dx * s, cy + dy * s, 16 * s, outline=MIST, fill=MOSS if i % 2 else TEAL, width=2)
    line(k, [(cx + 170 * s, cy + 120 * s), (cx + 60 * s, cy - 80 * s)], fill=MIST, width=5)

def scroll(k, cx, cy, w=300, h=380, color=FOG):
    rect(k, cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, outline=color, fill=FIELD2, width=4)
    rrect(k, cx - w / 2 - 26, cy - h / 2 - 22, cx + w / 2 + 26, cy - h / 2 + 10, 12, outline=MIST, fill=MOSS_DARK, width=3)
    rrect(k, cx - w / 2 - 26, cy + h / 2 - 10, cx + w / 2 + 26, cy + h / 2 + 22, 12, outline=MIST, fill=MOSS_DARK, width=3)

def clay_figure(k, cx, base, s=1.0, color=FOG):
    circ(k, cx, base - 230 * s, 48 * s, outline=color, fill=FIELD2, width=4)
    poly(k, [(cx - 70 * s, base - 180 * s), (cx + 70 * s, base - 180 * s), (cx + 100 * s, base), (cx - 100 * s, base)],
         outline=color, fill=MOSS_DARK, width=4)
    line(k, [(cx - 66 * s, base - 150 * s), (cx - 130 * s, base - 80 * s)], fill=color, width=8)
    line(k, [(cx + 66 * s, base - 150 * s), (cx + 130 * s, base - 90 * s)], fill=color, width=8)
    arc(k, cx - 20 * s, base - 230 * s, cx + 20 * s, base - 210 * s, 20, 160, fill=MIST, width=3)

def pottery_wheel(k, cx, base, color=FOG):
    ell(k, cx - 170, base - 50, cx + 170, base + 30, outline=color, fill=MOSS_DARK, width=5)
    ell(k, cx - 170, base - 30, cx + 170, base + 50, outline=LINE, width=3)
    line(k, [(cx, base + 50), (cx, base + 90)], fill=LINE, width=6)
    ell(k, cx - 120, base + 80, cx + 120, base + 110, outline=LINE, width=3)
    pot(k, cx, base - 20, 130, 150, color=FOG)

def buddha(k, cx, base, s=1.0, color=FOG):
    # seated figure silhouette, halo
    circ(k, cx, base - 250 * s, 120 * s, outline=LINE, width=3)
    circ(k, cx, base - 250 * s, 140 * s, outline=SLATE, width=2)
    circ(k, cx, base - 255 * s, 52 * s, outline=color, fill=FIELD2, width=4)
    circ(k, cx, base - 312 * s, 16 * s, outline=color, fill=FIELD2, width=3)
    poly(k, [(cx - 60 * s, base - 200 * s), (cx + 60 * s, base - 200 * s), (cx + 110 * s, base - 60 * s),
             (cx - 110 * s, base - 60 * s)], outline=color, fill=MOSS_DARK, width=4)
    ell(k, cx - 170 * s, base - 70 * s, cx + 170 * s, base + 10 * s, outline=color, fill=FIELD2, width=4)
    for i in range(-3, 4):
        arc(k, cx + i * 46 * s - 22 * s, base - 60 * s, cx + i * 46 * s + 22 * s, base - 10 * s, 180, 360, fill=LINE, width=2)

def paifang(k, cx, base, w=420, color=FOG):
    h = 330
    for x in (cx - w / 2, cx - w / 6, cx + w / 6, cx + w / 2):
        line(k, [(x, base), (x, base - h + 60)], fill=MIST, width=9)
    roof(k, cx, base - h + 50, w + 80, 70, color=color)
    roof(k, cx, base - h + 140, w * 0.62, 50, color=LINE)
    line(k, [(cx - w / 2, base - h + 190), (cx + w / 2, base - h + 190)], fill=LINE, width=4)
    rect(k, cx - 60, base - h + 150, cx + 60, base - h + 190, outline=MIST, fill=MOSS_DARK, width=3)

def rock_arch(k, color=FOG):
    # natural stone arch / 天生橋
    poly(k, [(-330, 250), (-300, -40), (-230, -150), (-120, -190), (60, -200), (210, -160), (290, -60),
             (320, 250)], outline=color, fill=MOSS_DARK, width=5)
    pie(k, -130, 20, 150, 330, 180, 360, outline=FOG, fill=DEEP, width=5)
    for i in range(3):
        line(k, [(-270 + i * 20, 40 + i * 60), (-190 + i * 10, 20 + i * 60)], fill=SLATE, width=2)
        line(k, [(200 + i * 10, 30 + i * 60), (280, 50 + i * 60)], fill=SLATE, width=2)

def danxia(k, cx, base, w=300, h=330, color=FOG):
    poly(k, [(cx - w / 2, base), (cx - w / 2 + 20, base - h * 0.8), (cx - w * 0.2, base - h),
             (cx + w * 0.25, base - h * 0.95), (cx + w / 2 - 10, base - h * 0.7), (cx + w / 2, base)],
         outline=color, fill=MOSS_DARK, width=5)
    for i in range(1, 6):
        yy = base - h * 0.13 * i
        line(k, [(cx - w / 2 + 12, yy), (cx + w / 2 - 12, yy + 6)], fill=LINE if i % 2 else SLATE, width=3)

def crystal(k, cx, base, w=70, h=170, color=FOG):
    poly(k, [(cx - w / 2, base), (cx - w / 2, base - h * 0.7), (cx, base - h), (cx + w / 2, base - h * 0.7), (cx + w / 2, base)],
         outline=color, fill=FIELD2, width=4)
    line(k, [(cx, base - h), (cx, base)], fill=LINE, width=2)

# ---- per-stop motifs ----------------------------------------------------------

def m_solar_factory(k):
    sun(k, -230, -230, 46)
    # factory
    rect(k, -60, -60, 330, 230, outline=FOG, fill=FIELD2, width=5)
    poly(k, [(-60, -60), (-60, -150), (40, -60), (40, -150), (140, -60), (140, -150), (240, -60), (240, -150), (330, -60)],
         outline=FOG, fill=FIELD2, width=4)
    rect(k, 270, -250, 320, -120, outline=MIST, fill=MOSS_DARK, width=4)
    smoke(k, 280, -260)
    for c in range(3):
        rect(k, -30 + c * 120, -10, 40 + c * 120, 70, outline=LINE, width=3)
    rect(k, 100, 120, 180, 230, outline=MIST, fill=MOSS_DARK, width=3)
    # solar panel in front
    poly(k, [(-360, 230), (-150, 230), (-190, 60), (-350, 60)], outline=FOG, fill=MOSS_DARK, width=5)
    for i in range(1, 3):
        line(k, [(-360 + i * 0, 60 + i * 56), (-150 - i * 12, 60 + i * 56)], fill=LINE, width=2)
    for i in range(1, 4):
        t = i / 4
        line(k, [(-350 + t * 160, 60), (-360 + t * 210, 230)], fill=LINE, width=2)
    line(k, [(-260, 230), (-260, 270)], fill=LINE, width=5)
    ground(k, 270)

def wetland(k, variant=0):
    if variant == 0:
        sun(k, 230, -220, 40)
    else:
        # small bird silhouettes
        for bx, by, s in ((-220, -230, 1), (-120, -270, 0.7), (200, -200, 0.8)):
            arc(k, bx - 40 * s, by - 20 * s, bx, by + 20 * s, 200, 340, fill=MIST, width=4)
            arc(k, bx, by - 20 * s, bx + 40 * s, by + 20 * s, 200, 340, fill=MIST, width=4)
    reeds = [(-330, 170), (-290, 120), (-250, 190), (250, 130), (300, 180), (340, 110)]
    if variant == 1:
        reeds = [(-340, 120), (-300, 190), (280, 160), (330, 120)]
    for x, h in reeds:
        reed(k, x, 120, h, lean=(x % 3) * 4 - 4)
    if variant == 0:
        lotus(k, -40, 40, 1.1)
        lotus(k, 150, 90, 0.6)
    else:
        lotus(k, 60, 20, 1.0)
        lotus(k, -150, 80, 0.7)
        lotus(k, 190, 100, 0.5)
    waves(k, 150, n=4, gap=32)
    if variant == 1:
        # boardwalk
        poly(k, [(-360, 300), (-120, 250), (200, 300), (360, 270)], outline=MIST, width=3)

def m_school(k, secondary=False):
    school_building(k, 0, 80, 460, 230, floors=3 if secondary else 2)
    ground(k, 80)
    open_book(k, 0, 170, 330, 100)
    if secondary:
        # pencil
        poly(k, [(230, 290), (330, 190), (350, 210), (250, 310)], outline=LINE, fill=MOSS_DARK, width=3)
        poly(k, [(330, 190), (345, 175), (365, 195), (350, 210)], outline=LINE, width=2)

def m_botanical(k):
    # greenhouse
    rect(k, -250, -40, 250, 250, outline=FOG, fill=FIELD2, width=5)
    poly(k, [(-250, -40), (0, -230), (250, -40)], outline=FOG, fill=FIELD2, width=5)
    for x in (-125, 0, 125):
        line(k, [(x, -40 if x else -230), (x, 250)], fill=LINE, width=3)
    line(k, [(-250, 100), (250, 100)], fill=LINE, width=3)
    line(k, [(0, -230), (0, -290)], fill=MIST, width=3)
    # plants in front
    leaf(k, -300, 260, 170, 60, -75)
    leaf(k, -250, 270, 130, 50, -110)
    leaf(k, 300, 260, 170, 60, -105)
    leaf(k, 250, 270, 130, 50, -70)
    flower(k, 0, 190, 36)
    ground(k, 270)

def m_farm(k):
    sun(k, -250, -230, 40)
    # barn
    rect(k, 120, -60, 340, 120, outline=FOG, fill=FIELD2, width=5)
    poly(k, [(100, -60), (230, -180), (360, -60)], outline=FOG, fill=MOSS_DARK, width=5)
    rect(k, 200, 20, 260, 120, outline=LINE, width=3)
    # crop rows in perspective
    for i in range(6):
        y = 150 + i * 26
        line(k, [(-360 + i * 30, y), (360 - i * 10, y)], fill=SLATE if i % 2 else LINE, width=3)
    for i in range(7):
        x = -300 + i * 70
        leaf(k, x, 150, 60, 26, -90, color=MIST, fill=MOSS)
    ground(k, 300)

def m_green_produce(k):
    # crate of produce
    rect(k, -260, 20, 260, 250, outline=FOG, fill=FIELD2, width=5)
    for i in range(1, 4):
        line(k, [(-260, 20 + i * 57), (260, 20 + i * 57)], fill=LINE, width=3)
    line(k, [(-250, 30), (250, 240)], fill=SLATE, width=3)
    line(k, [(250, 30), (-250, 240)], fill=SLATE, width=3)
    for i, x in enumerate((-170, -60, 60, 170)):
        circ(k, x, -30, 58, outline=MIST, fill=MOSS_DARK, width=4)
        leaf(k, x, -80, 50, 22, -70 if i % 2 else -120)
    # leaf badge
    circ(k, 0, 135, 44, outline=FOG, fill=FIELD2, width=3)
    leaf(k, -18, 155, 50, 24, -50, color=MIST)

def m_turtle_reserve(k):
    waves(k, -250, n=2, gap=30, color=SLATE)
    turtle(k, -20, -20, 1.15)
    # sandy beach with nest
    pie(k, -420, 170, 420, 420, 180, 360, outline=LINE, fill=FIELD2, width=3)
    ell(k, 150, 200, 300, 250, outline=MIST, width=3)
    for dx, dy in ((190, 222), (225, 214), (255, 226), (215, 236)):
        ell(k, dx - 12, dy - 16, dx + 12, dy + 16, outline=FOG, width=2)

def m_lake_pavilion(k):
    # willow
    line(k, [(-280, 120), (-280, -200)], fill=MIST, width=8)
    for i in range(7):
        x = -360 + i * 26
        pts = [(-280, -190)]
        for t in range(0, 10):
            pts.append(((-280 + (x + 280) * t / 9) + math.sin(t) * 6, -190 + t * 30))
        line(k, pts, fill=LINE, width=3)
    # pavilion
    roof(k, 120, -60, 300, 90)
    columns(k, (20, 220), -60, 90)
    rect(k, 10, 20, 230, 40, outline=LINE, width=3)
    rect(k, 0, 90, 240, 115, outline=FOG, fill=FIELD2, width=3)
    waves(k, 160, n=4, gap=34)

def m_science(k):
    # atom
    cx, cy = 0, -30
    circ(k, cx, cy, 26, outline=FOG, fill=MIST, width=3)
    for rot in (0, 60, 120):
        pts = []
        a0 = math.radians(rot)
        for i in range(73):
            t = i / 72 * 2 * math.pi
            x, y = math.cos(t) * 260, math.sin(t) * 90
            pts.append((cx + x * math.cos(a0) - y * math.sin(a0), cy + x * math.sin(a0) + y * math.cos(a0)))
        line(k, pts, fill=FOG if rot == 0 else LINE, width=4)
        ex, ey = cx + 260 * math.cos(a0), cy + 260 * math.sin(a0)
        circ(k, ex, ey, 14, outline=MIST, fill=TEAL, width=2)
    ground(k, 270)
    for i, x in enumerate((-200, 0, 200)):
        rect(k, x - 50, 210, x + 50, 270, outline=LINE, width=3)

def geology(k, variant=0):
    if variant == 0:
        mountains(k, [(-220, -120), (-40, -250), (180, -90)], 40)
        # strata block in front
        poly(k, [(-300, 60), (300, 60), (340, 260), (-340, 260)], outline=FOG, fill=FIELD2, width=5)
        for i in range(1, 4):
            y = 60 + i * 50
            pts = []
            for x in range(-300 - i * 10, 301 + i * 10, 12):
                pts.append((x, y + math.sin(x / 50 + i) * 8))
            line(k, pts, fill=LINE if i % 2 else SLATE, width=3)
        # fossil spiral
        pts = []
        for a in range(0, 900, 12):
            r = 6 + a * 0.035
            pts.append((150 + math.cos(math.radians(a)) * r, 170 + math.sin(math.radians(a)) * r))
        line(k, pts, fill=MIST, width=3)
    else:
        # museum display: strata sample + crystals
        frame_picture(k, -340, -250, 60, 250)
        for i in range(1, 6):
            y = -250 + i * 83
            pts = [(x, y + math.sin(x / 40 + i) * 10) for x in range(-320, 41, 12)]
            line(k, pts, fill=LINE if i % 2 else SLATE, width=3)
        rect(k, 110, 150, 350, 250, outline=FOG, fill=MOSS_DARK, width=4)
        crystal(k, 170, 160, 70, 200)
        crystal(k, 240, 160, 80, 300)
        crystal(k, 310, 160, 60, 150)
        # magnifier
        circ(k, 200, -170, 70, outline=MIST, width=5)
        line(k, [(250, -120), (320, -50)], fill=MIST, width=9)

def ancient_city(k, variant=0):
    fort_wall(k, -360, 360, 20, 260)
    # gate tower
    rect(k, -150, -120, 150, 20, outline=FOG, fill=FIELD2, width=4)
    for x in (-110, -40, 40, 110):
        rect(k, x - 16, -90, x + 16, -40, outline=LINE, width=2)
    roof(k, 0, -120, 380, 100)
    roof(k, 0, -210, 260, 70, color=LINE)
    # gate arch
    rect(k, -60, 130, 60, 260, outline=MIST, fill=INK, width=4)
    arc(k, -60, 70, 60, 190, 180, 360, fill=MIST, width=4)
    if variant == 1:
        # watchtowers at corners
        for x in (-320, 320):
            rect(k, x - 40, -60, x + 40, 20, outline=FOG, fill=FIELD2, width=4)
            roof(k, x, -60, 110, 40, color=LINE)

def kiln(k, variant=0):
    kiln_dome(k, -130 if variant else 0, 200, 340, 230)
    smoke(k, -150 if variant else -20, -60)
    if variant == 0:
        pot(k, 250, 230, 130, 160)
        ground(k, 240)
    else:
        pot(k, 200, 120, 110, 140)
        pot(k, 290, 250, 100, 120)
        # small figurine
        clay_figure(k, 170, 260, 0.55)
        ground(k, 265)

def temple(k, variant=0):
    roof(k, 0, -90, 640, 130)
    roof(k, 0, -210, 380, 80, color=LINE)
    rect(k, -260, -90, 260, 200, outline=FOG, fill=FIELD2, width=5)
    columns(k, (-250, -125, 125, 250), -90, 200, color=MIST, width=8)
    rect(k, -60, 20, 60, 200, outline=LINE, fill=MOSS_DARK, width=3)
    for s in (-1, 1):
        ell(k, s * 190 - 26, -50, s * 190 + 26, 30, outline=MIST, fill=MOSS, width=3)
        line(k, [(s * 190, -90), (s * 190, -50)], fill=MIST, width=2)
    steps(k, 0, 200, 560, 3)
    if variant == 1:
        for s in (-1, 1):
            circ(k, s * 320, 200, 30, outline=LINE, fill=MOSS_DARK, width=3)

def opera_museum(k):
    # stage with curtains
    rect(k, -340, -260, 340, 250, outline=FOG, fill=FIELD2, width=5)
    for s in (-1, 1):
        pts = [(s * 340, -260)]
        for t in range(0, 11):
            pts.append((s * (340 - 90 - math.sin(t * 1.3) * 14), -260 + t * 46))
        pts.append((s * 340, 200))
        poly(k, pts, outline=LINE, fill=MOSS_DARK, width=3)
    arc(k, -340, -300, 340, -180, 0, 180, fill=FOG, width=0)
    poly(k, [(-340, -260), (-200, -200), (0, -170), (200, -200), (340, -260)], outline=FOG, width=4)
    opera_mask(k, 0, -10, 210, 270)
    line(k, [(-340, 250), (340, 250)], fill=MIST, width=6)

def opera_centre(k):
    fan_shape(k, 0, 170, 330, 200, 340, ribs=10)
    # pipa-like instrument
    ell(k, -60, -40, 60, 150, outline=MIST, fill=MOSS_DARK, width=4)
    rect(k, -14, -250, 14, -30, outline=MIST, fill=MOSS_DARK, width=3)
    for x in (-6, 0, 6):
        line(k, [(x, -230), (x, 120)], fill=LINE, width=1)
    for y in (20, 50, 80):
        line(k, [(-30, y), (30, y)], fill=LINE, width=2)
    # notes
    for x, y in ((-250, -150), (240, -190)):
        circ(k, x, y, 14, outline=FOG, fill=FOG, width=2)
        line(k, [(x + 13, y), (x + 13, y - 70)], fill=FOG, width=3)

def modern_museum(k, variant=0):
    if variant == 0:
        rect(k, -330, -150, 330, 220, outline=FOG, fill=FIELD2, width=5)
        rect(k, -360, -190, 360, -150, outline=FOG, fill=MOSS_DARK, width=4)
        for i in range(4):
            rect(k, -280 + i * 150, -100, -200 + i * 150, 160, outline=LINE, width=3)
            line(k, [(-240 + i * 150, -100), (-240 + i * 150, 160)], fill=SLATE, width=2)
        rect(k, -50, 120, 50, 220, outline=MIST, fill=MOSS_DARK, width=3)
        steps(k, 0, 220, 680, 2)
    else:
        # colonnade museum
        poly(k, [(-340, -120), (0, -270), (340, -120)], outline=FOG, fill=FIELD2, width=5)
        rect(k, -350, -120, 350, -90, outline=FOG, fill=MOSS_DARK, width=3)
        columns(k, (-280, -170, -60, 60, 170, 280), -90, 190, color=MIST, width=10)
        rect(k, -350, 190, 350, 220, outline=FOG, fill=MOSS_DARK, width=3)
        steps(k, 0, 220, 700, 2)

def port(k):
    junk(k, -60, 120, 1.0, sails=2)
    waves(k, 170, n=4, gap=32)
    # bollard and rope on quay
    rect(k, 270, 110, 310, 170, outline=MIST, fill=MOSS_DARK, width=3)
    ell(k, 262, 98, 318, 122, outline=MIST, width=3)

def arcade_houses(k, variant=0):
    # row of arcade shophouses
    n = 4 if variant == 0 else 3
    w = 680 / n
    x0 = -340
    for i in range(n):
        x = x0 + i * w
        rect(k, x, -200 + (i % 2) * 30, x + w, 230, outline=FOG, fill=FIELD2, width=4)
        for f in range(2):
            for c in range(2):
                wx = x + 18 + c * (w - 36) / 2
                wy = -180 + (i % 2) * 30 + f * 110
                rect(k, wx, wy, wx + (w - 36) / 2 - 14, wy + 80, outline=LINE, width=2)
        arc(k, x + 20, 150, x + w - 20, 290, 180, 360, fill=MIST, width=4)
    line(k, [(-360, 230), (360, 230)], fill=MIST, width=5)

def tomb_museum(k, twin=False):
    if not twin:
        # burial mound with museum hall
        pie(k, -260, -60, 260, 300, 180, 360, outline=LINE, fill=MOSS_DARK, width=4)
        rect(k, -200, 20, 200, 230, outline=FOG, fill=FIELD2, width=5)
        rect(k, -230, -10, 230, 20, outline=FOG, fill=MOSS_DARK, width=3)
        columns(k, (-150, -50, 50, 150), 20, 230, color=LINE, width=6)
        rect(k, -30, 120, 30, 230, outline=MIST, width=3)
        ground(k, 240)
    else:
        for cx in (-180, 180):
            pie(k, cx - 150, -80, cx + 150, 220, 180, 360, outline=FOG, fill=MOSS_DARK, width=5)
            rect(k, cx - 34, 10, cx + 34, 70, outline=MIST, fill=INK, width=3)
            arc(k, cx - 34, -24, cx + 34, 44, 180, 360, fill=MIST, width=3)
        ground(k, 80)
        # stone path
        for i, (w, y) in enumerate(((70, 110), (90, 150), (110, 190), (130, 230))):
            line(k, [(-w / 2, y), (w / 2, y)], fill=LINE, width=6)

def mosque(k, variant=0):
    if variant == 0:
        # prayer hall with dome and crescent
        rect(k, -220, -20, 220, 240, outline=FOG, fill=FIELD2, width=5)
        dome(k, 0, -20, 300, 200)
        line(k, [(0, -220), (0, -260)], fill=MIST, width=3)
        crescent(k, 0, -285, 26)
        rect(k, -40, 100, 40, 240, outline=MIST, fill=MOSS_DARK, width=3)
        arc(k, -40, 60, 40, 140, 180, 360, fill=MIST, width=3)
        for s in (-1, 1):
            rect(k, s * 140 - 26, 60, s * 140 + 26, 150, outline=LINE, width=3)
            arc(k, s * 140 - 26, 34, s * 140 + 26, 86, 180, 360, fill=LINE, width=3)
        ground(k, 240)
    else:
        # tall minaret tower beside a small hall
        rect(k, -120, -230, -20, 240, outline=FOG, fill=FIELD2, width=5)
        poly(k, [(-130, -230), (-70, -310), (-10, -230)], outline=FOG, fill=MOSS_DARK, width=4)
        crescent(k, -70, -335, 18)
        for y in (-160, -60, 40):
            rect(k, -86, y, -54, y + 50, outline=LINE, width=2)
            arc(k, -86, y - 16, -54, y + 16, 180, 360, fill=LINE, width=2)
        rect(k, -20, 40, 300, 240, outline=FOG, fill=FIELD2, width=5)
        dome(k, 140, 40, 220, 140, color=LINE)
        rect(k, 110, 140, 170, 240, outline=MIST, fill=MOSS_DARK, width=3)
        ground(k, 240)

def academy_gate(k):
    # gate with star emblem and flag
    rect(k, -300, -40, -110, 240, outline=FOG, fill=FIELD2, width=5)
    rect(k, 110, -40, 300, 240, outline=FOG, fill=FIELD2, width=5)
    rect(k, -150, -90, 150, 240, outline=FOG, fill=FIELD2, width=5)
    roof(k, 0, -90, 360, 70)
    rect(k, -60, 60, 60, 240, outline=MIST, fill=INK, width=3)
    arc(k, -60, 0, 60, 120, 180, 360, fill=MIST, width=3)
    star5(k, 0, -40, 30, color=MIST)
    line(k, [(0, -160), (0, -310)], fill=MIST, width=4)
    poly(k, [(0, -310), (110, -280), (0, -250)], outline=FOG, fill=MOSS, width=3)
    ground(k, 240)

def memorial_hall(k, variant=0):
    rect(k, -280, -60, 280, 210, outline=FOG, fill=FIELD2, width=5)
    roof(k, 0, -60, 640, 90)
    columns(k, (-220, -110, 110, 220), -60, 210, color=MIST, width=8)
    rect(k, -50, 60, 50, 210, outline=LINE, fill=MOSS_DARK, width=3)
    steps(k, 0, 210, 580, 3)
    if variant == 0:
        rect(k, -90, -20, 90, 20, outline=LINE, width=3)
    else:
        for s in (-1, 1):
            flower(k, s * 320, 230, 24)

def mansion(k, variant=0):
    rect(k, -300, -120, 300, 220, outline=FOG, fill=FIELD2, width=5)
    if variant == 0:
        rect(k, -330, -160, 330, -120, outline=FOG, fill=MOSS_DARK, width=4)
        for i in range(-5, 6):
            rect(k, i * 56 - 16, -200, i * 56 + 16, -160, outline=LINE, width=3)
    else:
        roof(k, 0, -120, 660, 80, color=LINE)
    for f in range(2):
        for c in range(5):
            if f == 1 and c == 2:
                continue
            x = -250 + c * 110
            y = -80 + f * 140
            rect(k, x, y, x + 70, y + 90, outline=LINE, width=3)
            arc(k, x, y - 30, x + 70, y + 30, 180, 360, fill=LINE, width=2)
    rect(k, -40, 100, 40, 220, outline=MIST, fill=MOSS_DARK, width=3)
    steps(k, 0, 220, 200, 2)

def octagon_hall(k):
    # octagonal memorial hall with double roof
    def octagon(cx, cy, r, color, fill):
        pts = [(cx + math.cos(math.radians(22.5 + i * 45)) * r, cy + math.sin(math.radians(22.5 + i * 45)) * r * 0.55)
               for i in range(8)]
        poly(k, pts, outline=color, fill=fill, width=4)
    octagon(0, -150, 330, FOG, FIELD2)
    octagon(0, -250, 200, LINE, MOSS_DARK)
    line(k, [(0, -330), (0, -360)], fill=MIST, width=3)
    circ(k, 0, -368, 10, outline=MIST, width=2)
    pts = [(math.cos(math.radians(22.5 + i * 45)) * 250, -110 + math.sin(math.radians(22.5 + i * 45)) * 40) for i in range(8)]
    poly(k, pts + [(-250, 200), (250, 200)], outline=FOG, fill=FIELD2, width=4)
    columns(k, (-190, -95, 0, 95, 190), -80, 200, color=MIST, width=7)
    rect(k, -40, 90, 40, 200, outline=LINE, fill=MOSS_DARK, width=3)
    steps(k, 0, 200, 540, 3)

def martyr_cemetery(k):
    # monument obelisk
    poly(k, [(-50, 120), (-34, -250), (0, -300), (34, -250), (50, 120)], outline=FOG, fill=FIELD2, width=5)
    rect(k, -90, 120, 90, 170, outline=FOG, fill=MOSS_DARK, width=4)
    rect(k, -130, 170, 130, 210, outline=FOG, fill=FIELD2, width=4)
    for s in (-1, 1):
        for i in range(3):
            x = s * (180 + i * 60)
            flower(k, x, 150 - i * 10, 26)
            line(k, [(x, 176 - i * 10), (x, 250)], fill=LINE, width=3)
    ground(k, 250)

def culture_centre(k):
    # books and music note
    for i, (x, h, c) in enumerate(((-220, 300, FOG), (-140, 340, LINE), (-60, 280, FOG))):
        rect(k, x, 230 - h, x + 64, 230, outline=c, fill=FIELD2, width=4)
        line(k, [(x + 12, 230 - h + 30), (x + 52, 230 - h + 30)], fill=LINE, width=2)
    poly(k, [(20, -60), (80, -80), (90, 200), (30, 230)], outline=MIST, fill=MOSS_DARK, width=4)
    # music note
    ell(k, 170, 150, 230, 200, outline=FOG, fill=FOG, width=3)
    line(k, [(226, 176), (226, 20)], fill=FOG, width=5)
    line(k, [(226, 20), (310, 50)], fill=FOG, width=6)
    ground(k, 232)
    # masks tiny
    circ(k, 250, -170, 60, outline=LINE, width=3)

def clan_hall(k):
    # 三進院落正面：高脊、兩側鑊耳山牆
    for s_ in (-1, 1):
        x = s_ * 300
        pts = [(x - 50, 220)]
        for i in range(21):
            a = math.pi * i / 20
            pts.append((x - math.cos(a) * 50 * s_ * 0 + math.cos(math.pi - a) * 50, 40 - math.sin(a) * 70))
        pts.append((x + 50, 220))
        poly(k, pts, outline=LINE, fill=MOSS_DARK, width=4)
    rect(k, -250, -20, 250, 230, outline=FOG, fill=FIELD2, width=5)
    roof(k, 0, -20, 560, 110)
    # ridge ornaments
    for x in (-120, -60, 0, 60, 120):
        poly(k, [(x - 14, -128), (x, -160 - (10 if x == 0 else 0)), (x + 14, -128)], outline=MIST, fill=MOSS, width=2)
    # grey brick courses
    for y in range(10, 220, 26):
        line(k, [(-240, y), (-90, y)], fill=SLATE, width=2)
        line(k, [(90, y), (240, y)], fill=SLATE, width=2)
    rect(k, -70, 60, 70, 230, outline=MIST, fill=INK, width=4)
    for s_ in (-1, 1):
        circ(k, s_ * 40, 150, 7, outline=MIST, width=2)
    steps(k, 0, 230, 220, 2)

def lingnan_garden(k):
    tree(k, -250, 200, 220, 80)
    # lingnan house with curved gable
    rect(k, -60, -20, 300, 220, outline=FOG, fill=FIELD2, width=5)
    pts = []
    for i in range(31):
        t = i / 30
        x = -90 + t * 420
        pts.append((x, -20 - 120 * math.sin(math.pi * t) ** 0.7 - (40 if t < 0.05 or t > 0.95 else 0)))
    pts += [(300, -20), (-60, -20)]
    poly(k, pts, outline=FOG, fill=MOSS_DARK, width=4)
    rect(k, 80, 80, 160, 220, outline=MIST, fill=INK, width=3)
    for x in (-20, 220):
        rect(k, x, 20, x + 50, 80, outline=LINE, width=3)
    # pond
    ell(k, -340, 220, 60, 290, outline=LINE, width=3)
    ground(k, 230, x0=60)

def buddha_temple(k):
    roof(k, 0, -170, 680, 110)
    rect(k, -280, -170, 280, 240, outline=FOG, fill=FIELD2, width=4)
    columns(k, (-270, 270), -170, 240, color=MIST, width=8)
    buddha(k, 0, 220, 0.95)
    steps(k, 0, 240, 600, 2)

def xiguan_house(k):
    # narrow tall house facade: pediment, windows with shutters, door
    rect(k, -170, -150, 170, 270, outline=FOG, fill=FIELD2, width=5)
    poly(k, [(-200, -150), (-120, -250), (120, -250), (200, -150)], outline=FOG, fill=MOSS_DARK, width=5)
    circ(k, 0, -200, 20, outline=LINE, width=3)
    for y in (-110, 20):
        for x in (-120, 40):
            rect(k, x, y, x + 80, y + 90, outline=LINE, width=3)
            line(k, [(x + 40, y), (x + 40, y + 90)], fill=SLATE, width=2)
    rect(k, -50, 140, 50, 270, outline=MIST, fill=MOSS_DARK, width=3)
    line(k, [(-170, 130), (170, 130)], fill=LINE, width=3)
    ground(k, 270)

def cannon_fort(k):
    fort_wall(k, -360, 360, 40, 250)
    cannon(k, 0, 20)
    waves(k, 270, n=1)

def memorial_pools(k):
    # memorial stele + two pools
    poly(k, [(-40, -40), (-30, -270), (0, -310), (30, -270), (40, -40)], outline=FOG, fill=FIELD2, width=5)
    rect(k, -80, -40, 80, 0, outline=FOG, fill=MOSS_DARK, width=4)
    for cx in (-180, 180):
        rect(k, cx - 150, 60, cx + 150, 250, outline=FOG, fill=MOSS_DARK, width=5)
        waves(k, 130, x0=cx - 120, x1=cx + 120, n=2, gap=40, color=LINE)
    ground(k, 0, x0=-360, x1=360)

def naval_museum(k):
    # warship
    poly(k, [(-330, 60), (330, 60), (270, 170), (-270, 170)], outline=FOG, fill=FIELD2, width=5)
    rect(k, -150, -40, 120, 60, outline=FOG, fill=MOSS_DARK, width=4)
    rect(k, -60, -130, 60, -40, outline=FOG, fill=FIELD2, width=4)
    line(k, [(0, -130), (0, -260)], fill=MIST, width=4)
    poly(k, [(0, -260), (70, -240), (0, -220)], outline=LINE, fill=MOSS, width=2)
    line(k, [(-220, -20), (-120, -20)], fill=MIST, width=8)
    line(k, [(170, -20), (260, -20)], fill=MIST, width=8)
    for x in (-90, -30, 30, 90):
        circ(k, x, 10, 10, outline=LINE, width=2)
    waves(k, 200, n=3, gap=30)

def garden_bridge(k):
    # zigzag bridge and pavilion
    roof(k, 200, -120, 220, 70)
    columns(k, (130, 270), -120, 40)
    line(k, [(-360, 120), (-240, 120), (-180, 60), (-60, 60), (0, 120), (120, 120)], fill=FOG, width=6)
    line(k, [(-360, 70), (-250, 70), (-190, 10), (-50, 10), (10, 70), (120, 70)], fill=LINE, width=3)
    for x in (-330, -250, 60):
        line(k, [(x, 120), (x, 220)], fill=LINE, width=3)
    waves(k, 200, n=3, gap=30)
    lotus(k, -200, 250, 0.5)

def residence(k, variant=0):
    if variant == 0:
        rect(k, -250, -60, 250, 230, outline=FOG, fill=FIELD2, width=5)
        roof(k, 0, -60, 580, 110)
        rect(k, -40, 80, 40, 230, outline=MIST, fill=MOSS_DARK, width=3)
        for s in (-1, 1):
            rect(k, s * 140 - 40, 20, s * 140 + 40, 110, outline=LINE, width=3)
        steps(k, 0, 230, 160, 2)
        tree(k, 310, 240, 180, 50)
    else:
        # western-style residence with tower
        rect(k, -300, -60, 180, 240, outline=FOG, fill=FIELD2, width=5)
        poly(k, [(-320, -60), (-60, -200), (200, -60)], outline=FOG, fill=MOSS_DARK, width=4)
        rect(k, 180, -200, 320, 240, outline=FOG, fill=FIELD2, width=5)
        poly(k, [(170, -200), (250, -310), (330, -200)], outline=FOG, fill=MOSS_DARK, width=4)
        for y in (-20, 100):
            for x in (-250, -150, -50):
                rect(k, x, y, x + 60, y + 80, outline=LINE, width=3)
        rect(k, 220, -140, 280, -60, outline=LINE, width=3)
        rect(k, 220, 100, 280, 240, outline=MIST, fill=MOSS_DARK, width=3)
        ground(k, 240)

def art_museum(k):
    frame_picture(k, -300, -260, 300, 200)
    mountains(k, [(-220, 60), (-80, -120), (80, 20), (220, -60)], 170, color=LINE, fill=MOSS_DARK, width=4)
    circ(k, 170, -160, 40, outline=MIST, width=3)
    line(k, [(-340, 240), (340, 240)], fill=MIST, width=5)
    for x in (-200, 0, 200):
        line(k, [(x, 200), (x, 240)], fill=SLATE, width=2)
        circ(k, x, 200, 8, outline=MIST, fill=MIST, width=2)

def gallery_wall(k):
    frames = [(-330, -250, -60, -40), (-30, -250, 150, -110), (180, -250, 330, -40),
              (-330, -10, -170, 200), (-140, -10, 120, 200), (150, 10, 330, 200)]
    for i, (x0, y0, x1, y1) in enumerate(frames):
        rect(k, x0, y0, x1, y1, outline=FOG, fill=FIELD2, width=5)
        if i % 3 == 0:
            mountains(k, [(x0 + 40, y1 - 60), ((x0 + x1) / 2, y0 + 50), (x1 - 30, y1 - 70)], y1 - 20, color=LINE, fill=MOSS_DARK, width=3)
        elif i % 3 == 1:
            circ(k, (x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) * 0.28, outline=LINE, fill=MOSS, width=3)
        else:
            for j in range(3):
                arc(k, x0 + 20, y0 + 30 + j * 30, x1 - 20, y0 + 90 + j * 30, 200, 340, fill=LINE, width=3)
    line(k, [(-360, 240), (360, 240)], fill=MIST, width=5)

def art_village(k):
    easel(k, -120, 250)
    # village houses
    for i, (x, y) in enumerate(((140, -40), (250, 60), (150, 140))):
        rect(k, x - 60, y, x + 60, y + 100, outline=FOG, fill=FIELD2, width=4)
        poly(k, [(x - 74, y), (x, y - 60), (x + 74, y)], outline=FOG, fill=MOSS_DARK, width=4)
        rect(k, x - 16, y + 50, x + 16, y + 100, outline=LINE, width=2)
    ground(k, 260)

def planning_gallery(k):
    # city skyline over a plan grid
    heights = [120, 220, 160, 280, 190, 240, 130]
    x = -340
    for i, h in enumerate(heights):
        w = 90
        rect(k, x, 40 - h, x + w, 40, outline=FOG, fill=FIELD2, width=4)
        for yy in range(int(40 - h + 24), 30, 40):
            line(k, [(x + 16, yy), (x + w - 16, yy)], fill=SLATE, width=2)
        x += w + 6
    # plan
    poly(k, [(-360, 80), (360, 80), (320, 280), (-320, 280)], outline=LINE, fill=MOSS_DARK, width=4)
    for i in range(1, 4):
        y = 80 + i * 50
        line(k, [(-350 + i * 8, y), (350 - i * 8, y)], fill=SLATE, width=2)
    pts = [(-260, 250), (-160, 150), (-20, 220), (120, 120), (260, 200)]
    line(k, pts, fill=MIST, width=4)
    for p in pts:
        circ(k, p[0], p[1], 9, outline=MIST, fill=FOG, width=2)

def landscape_scroll(k):
    scroll(k, 0, -10, 420, 440)
    mountains(k, [(-150, 40), (-40, -110), (90, 10)], 150, color=FOG, fill=MOSS_DARK, width=4)
    mountains(k, [(60, 90), (150, 0)], 170, color=LINE, fill=FIELD2, width=3)
    pine(k, -120, 180, 110, 70)
    waves(k, 150, x0=-180, x1=180, n=1, color=SLATE)

def courtyard(k, variant=0):
    # courtyard house plan seen from above: outer wall, inner rooms around yard
    rect(k, -320, -250, 320, 260, outline=FOG, fill=FIELD2, width=5)
    rect(k, -320, -250, 320, -120, outline=LINE, fill=MOSS_DARK, width=3)
    rect(k, -320, 140, 320, 260, outline=LINE, fill=MOSS_DARK, width=3)
    rect(k, -320, -120, -200, 140, outline=LINE, width=3)
    rect(k, 200, -120, 320, 140, outline=LINE, width=3)
    rect(k, -200, -120, 200, 140, outline=MIST, width=3)
    if variant == 0:
        tree(k, 0, 110, 150, 50)
    else:
        ell(k, -90, -20, 90, 80, outline=LINE, width=3)
    rect(k, -40, 260, 40, 290, outline=MIST, width=3)

def shrine(k):
    roof(k, 0, -80, 520, 110)
    rect(k, -200, -80, 200, 220, outline=FOG, fill=FIELD2, width=5)
    columns(k, (-190, 190), -80, 220, color=MIST, width=8)
    # plaque
    rect(k, -80, -40, 80, 10, outline=LINE, width=3)
    # altar table with incense
    rect(k, -110, 120, 110, 140, outline=MIST, fill=MOSS_DARK, width=3)
    rect(k, -90, 140, 90, 220, outline=LINE, width=3)
    rect(k, -24, 80, 24, 120, outline=LINE, fill=MOSS, width=2)
    for x in (-10, 0, 10):
        line(k, [(x, 80), (x, 40)], fill=MIST, width=2)
    steps(k, 0, 220, 440, 2)

def clay_museum(k):
    clay_figure(k, -130, 230, 1.1)
    clay_figure(k, 140, 230, 0.85)
    ground(k, 232)
    # shelf
    line(k, [(-340, -250), (340, -250)], fill=LINE, width=4)

def ceramics_workshop(k):
    pottery_wheel(k, -80, 120)
    pot(k, 220, 60, 120, 150)
    pot(k, 250, 240, 100, 110)
    ground(k, 250)

def bridge(k):
    bridge_arches(k, -350, 350, -20, n=4)
    # small pavilion on bridge
    roof(k, 0, -50, 150, 50, color=LINE)
    columns(k, (-50, 50), -50, -20, color=MIST, width=4)
    waves(k, 210, n=3, gap=30)

def paifang_street(k):
    paifang(k, 0, 60, 460)
    # street perspective
    line(k, [(-360, 280), (-90, 70)], fill=LINE, width=3)
    line(k, [(360, 280), (90, 70)], fill=LINE, width=3)
    for i in range(3):
        y = 110 + i * 60
        line(k, [(-14, y), (14, y)], fill=SLATE, width=3)

def rock_pillar(k):
    mountains(k, [(-300, 60), (-200, -60)], 240, color=SLATE, fill=FIELD2, width=3)
    danxia(k, -40, 240, 220, 480)
    danxia(k, 220, 240, 160, 300)
    ground(k, 240)
    # stone arch small at side
    arc(k, 120, 140, 300, 300, 180, 360, fill=LINE, width=3)

def agri_tech(k):
    # greenhouse with sprouts and circuit nodes
    rect(k, -320, -60, 320, 240, outline=FOG, fill=FIELD2, width=5)
    poly(k, [(-320, -60), (-160, -220), (160, -220), (320, -60)], outline=FOG, fill=FIELD2, width=5)
    for x in (-160, 0, 160):
        line(k, [(x, -220 if abs(x) < 161 else -60), (x, 240)], fill=LINE, width=3)
    line(k, [(-320, 90), (320, 90)], fill=LINE, width=3)
    for x in (-220, -80, 80, 220):
        line(k, [(x, 230), (x, 150)], fill=MIST, width=3)
        leaf(k, x, 170, 60, 26, -140, color=MIST)
        leaf(k, x, 170, 60, 26, -40, color=MIST)
    # tech nodes on roof
    for x in (-80, 80):
        circ(k, x, -220, 12, outline=MIST, fill=TEAL, width=2)
    line(k, [(-80, -220), (0, -280), (80, -220)], fill=MIST, width=2)
    ground(k, 240)

def forest(k):
    pine(k, -240, 230, 330, 190)
    pine(k, 0, 250, 440, 240)
    pine(k, 230, 230, 300, 180)
    tree(k, 120, 260, 150, 50)
    ground(k, 260)

def eco_cycle(k):
    arrow_cycle(k, 0, -10, 210)
    # globe
    circ(k, 0, -10, 120, outline=FOG, fill=MOSS_DARK, width=4)
    ell(k, -50, -130, 50, 110, outline=LINE, width=2)
    line(k, [(-120, -10), (120, -10)], fill=LINE, width=2)
    arc(k, -116, -80, 116, 20, 10, 170, fill=LINE, width=2)
    leaf(k, -30, 40, 90, 40, -60, color=MIST, fill=MOSS)

def cliff_temple(k):
    # cliff face with a small temple built into it
    poly(k, [(-340, 270), (-320, -160), (-220, -290), (40, -310), (250, -250), (340, -120), (350, 270)],
         outline=FOG, fill=MOSS_DARK, width=5)
    for i in range(4):
        line(k, [(-280 + i * 30, -100 + i * 80), (-200 + i * 20, -130 + i * 80)], fill=SLATE, width=2)
        line(k, [(220, -60 + i * 70), (310, -40 + i * 70)], fill=SLATE, width=2)
    rect(k, -110, 40, 130, 230, outline=FOG, fill=FIELD2, width=4)
    roof(k, 10, 40, 300, 70)
    rect(k, -10, 130, 40, 230, outline=MIST, fill=INK, width=3)
    steps(k, 10, 230, 200, 2)

MOTIFS = {
    ("G1", "sustainable-enterprise"): m_solar_factory,
    ("G1", "haizhu-wetland"): lambda k: wetland(k, 0),
    ("G1", "other-guangzhou-wetland"): lambda k: wetland(k, 1),
    ("G1", "local-primary-school"): lambda k: m_school(k, False),
    ("G1", "yunxi-botanical"): m_botanical,
    ("G1", "organic-farm"): m_farm,

    ("G2", "green-agri-enterprise"): m_green_produce,
    ("G2", "huitung-turtle-reserve"): m_turtle_reserve,
    ("G2", "huizhou-west-lake"): m_lake_pavilion,
    ("G2", "huizhou-science-museum"): m_science,

    ("G3", "dapeng-geology-museum"): lambda k: geology(k, 0),
    ("G3", "dapeng-ancient-city"): lambda k: ancient_city(k, 0),

    ("G4", "nanfeng-kiln"): lambda k: kiln(k, 0),
    ("G4", "foshan-ancestral-temple"): lambda k: temple(k, 0),

    ("G5", "yueju-art-museum"): opera_museum,
    ("G5", "hung-sin-nui-centre"): opera_centre,
    ("G5", "guangdong-museum"): lambda k: modern_museum(k, 0),
    ("G5", "shiwan-ceramics"): lambda k: kiln(k, 1),
    ("G5", "foshan-ancestral-temple"): lambda k: temple(k, 0),

    ("G6", "whampoa-ancient-port"): port,
    ("G6", "thirteen-hongs-museum"): lambda k: arcade_houses(k, 0),
    ("G6", "nanyue-king-museum"): lambda k: tomb_museum(k, False),
    ("G6", "nanhan-tombs-museum"): lambda k: tomb_museum(k, True),
    ("G6", "xianxian-mosque"): lambda k: mosque(k, 0),
    ("G6", "huaisheng-mosque"): lambda k: mosque(k, 1),

    ("G7", "whampoa-military-academy"): academy_gate,
    ("G7", "xinhai-revolution-museum"): lambda k: memorial_hall(k, 0),
    ("G7", "sun-yat-sen-marshal-mansion"): lambda k: mansion(k, 0),
    ("G7", "sun-yat-sen-memorial-hall"): octagon_hall,
    ("G7", "yellow-flower-mound"): martyr_cemetery,
    ("G7", "guangzhou-cultural-centre"): culture_centre,

    ("G8", "sun-yat-sen-memorial-hall"): octagon_hall,
    ("G8", "shamian"): lambda k: arcade_houses(k, 1),
    ("G8", "modern-history-museum"): lambda k: modern_museum(k, 1),
    ("G8", "chen-clan-academy"): clan_hall,
    ("G8", "lingnan-impression"): lingnan_garden,
    ("G8", "chenghuang-temple"): lambda k: temple(k, 0),
    ("G8", "guangzhou-museum"): lambda k: modern_museum(k, 0),
    ("G8", "dafo-temple"): buddha_temple,
    ("G8", "xiguan-mansion"): xiguan_house,

    ("G10", "weiyuan-fort"): cannon_fort,
    ("G10", "lin-zexu-memorial"): memorial_pools,
    ("G10", "naval-battle-museum"): naval_museum,
    ("G10", "local-school"): lambda k: m_school(k, True),
    ("G10", "zhan-garden"): garden_bridge,
    ("G10", "cuiheng-sun-yat-sen"): lambda k: residence(k, 0),

    ("G11", "dafen-art-museum"): gallery_wall,
    ("G11", "dafen-oil-painting-village"): art_village,
    ("G11", "ocact-planning"): planning_gallery,
    ("G11", "guan-shanyue-museum"): landscape_scroll,

    ("G13", "danfu-courtyard"): lambda k: courtyard(k, 0),
    ("G13", "chen-cihong-residence"): lambda k: residence(k, 1),
    ("G13", "han-yu-temple"): shrine,
    ("G13", "dawu-clay-museum"): clay_museum,
    ("G13", "baishi-creative"): ceramics_workshop,
    ("G13", "guangji-bridge"): bridge,
    ("G13", "paifang-street"): paifang_street,
    ("G13", "local-school"): lambda k: m_school(k, True),

    ("G14", "yangyuan-tiansheng"): rock_pillar,
    ("G14", "wumazhai-agritech"): agri_tech,
    ("G14", "wolonggang-forest"): forest,
    ("G14", "geology-museum"): lambda k: geology(k, 1),
    ("G14", "local-secondary"): lambda k: m_school(k, True),
    ("G14", "eco-institute"): eco_cycle,
    ("G14", "jinshiyan"): cliff_temple,
}

# ---------------------------------------------------------------------------
# 站名斷行：按詞、標點、括號斷行，不拆開一個詞，不讓收尾標點落到下一行行首。
# ---------------------------------------------------------------------------

WORDS = """
可持續 發展 企業 垃圾 焚燒 發電廠 太陽能 技術 應用 廣州 廣州市 廣東省 廣東 海珠 濕地 公園
其他 位於 當地 一間 小學 中學 雲溪 植物園 有機 種植 農場 東升 農業 綠色 農產品 惠東 海龜
國家級 自然保護區 自然 保護區 惠州 西湖 科技館 大鵬 半島 國家 地質 地質公園 博物館 古城
南風 古灶 製陶廳 參與 製作 陶藝 佛山 祖廟 粵劇 藝術 藝術博物館 荔灣區 新館 活動 中心
紅線女 石灣 陶瓷 公仔街 黃埔 古港 歷史 陳列館 十三行 南越王 博物院 南漢 二陵 先賢寺 懷聖寺
軍校 舊址 辛亥革命 紀念館 孫中山 大元帥府 中山 紀念堂 黃花崗 七十二 烈士 陵園 文化館
沙面 建築群 近代史 陳家祠 嶺南 印象園 城隍廟 大佛寺 西關 大屋 威遠 炮台 虎門 林則徐
銷煙池 海戰 詹園 故居 翠亨村 大芬 美術館 油畫村 深圳 當代 城市 規劃館 關山月 澹浮院
陳慈黌 韓文公祠 大吳 泥塑 百師園 創意館 工作坊 廣濟橋 牌坊街 牌坊 陽元山 天生橋 全程
步行 小時 韶關市 韶關 五馬寨 科技 推廣 臥龍崗 原始 森林 景區 生態 保育 機構 南嶺
生態系統 系統 生物 多樣性 研究院 粵北 環境 循環 工廠 錦石岩
""".split()
WORDS = sorted(set(WORDS), key=len, reverse=True)

OPENERS = "（(「『《【"
CLOSERS = "）)」』》】，。、；：,.;:!?"

def tokenize(text):
    toks, i = [], 0
    while i < len(text):
        ch = text[i]
        if ch.isascii() and (ch.isalnum() or ch == "."):
            j = i
            while j < len(text) and text[j].isascii() and (text[j].isalnum() or text[j] == "."):
                j += 1
            toks.append(text[i:j]); i = j; continue
        hit = next((w for w in WORDS if text.startswith(w, i)), None)
        if hit:
            toks.append(hit); i += len(hit)
        else:
            toks.append(ch); i += 1
    # glue punctuation to neighbours
    merged = []
    for t in toks:
        if merged and all(c in CLOSERS for c in t):
            merged[-1] += t
        elif t == "／" and i < len(text):
            # 「／」跟後面的詞一齊，唔留喺行尾
            merged.append(t + "")
            pend = True
            continue
        elif t in "#*":
            if merged:
                merged[-1] += t
            else:
                merged.append(t)
        elif merged and merged[-1][-1:].isdigit() and t.startswith("小時"):
            merged[-1] += t
        elif merged and all(c in OPENERS for c in merged[-1]):
            merged[-1] += t
        else:
            merged.append(t)
    out = []
    j = 0
    while j < len(merged):
        if merged[j] == "／" and j + 1 < len(merged):
            out.append("／" + merged[j + 1]); j += 2
        else:
            out.append(merged[j]); j += 1
    return out

BREAK_AFTER = "、，,）)"

def layout_name(draw, name, max_width, sizes=(48, 44, 40, 36, 32)):
    toks = tokenize(name)
    for size in [z for z in sizes if z >= 40]:
        fnt = font(SERIF_BOLD, size)
        if draw.textlength(name, font=fnt) <= max_width:
            return fnt, size, [name]
    for size in sizes:
        fnt = font(SERIF_BOLD, size)
        if any(draw.textlength(t, font=fnt) > max_width for t in toks):
            continue
        lines, cur = [], ""
        for t in toks:
            if cur and draw.textlength(cur + t, font=fnt) > max_width:
                # prefer breaking after punctuation inside current line
                cut = -1
                for p in range(len(cur) - 1, 0, -1):
                    if cur[p - 1] in BREAK_AFTER and draw.textlength(cur[p:] + t, font=fnt) <= max_width:
                        cut = p
                        break
                if cut > 0:
                    lines.append(cur[:cut]); cur = cur[cut:] + t
                else:
                    lines.append(cur); cur = t
            else:
                cur += t
        if cur:
            lines.append(cur)
        if len(lines) <= 3 or size == sizes[-1]:
            return fnt, size, lines
    raise RuntimeError(name)

def draw_motif_layer(spec, inner):
    """Draw motif + faint constellation on its own layer, clipped to the inner frame."""
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    draw_constellation(ld, spec["id"], (inner[0] + 30, inner[1] + 30, inner[2] - 30, inner[3] - 30), SLATE, 4)
    fn = MOTIFS.get((spec["route"], spec["id"]))
    if fn is None:
        raise SystemExit(f"no motif for {spec['route']} {spec['id']}")
    fn(K(ld, inner))
    mask = Image.new("L", (WIDTH, HEIGHT), 0)
    ImageDraw.Draw(mask).rounded_rectangle((inner[0] + 6, inner[1] + 6, inner[2] - 6, inner[3] - 6), radius=16, fill=255)
    layer.putalpha(Image.fromarray(__import__("numpy").minimum(__import__("numpy").asarray(layer.getchannel("A")), __import__("numpy").asarray(mask))))
    return layer
def make_card(spec):
    img = Image.new("RGB", (WIDTH, HEIGHT), FIELD)
    px = img.load()
    seed = seed_u32(spec["id"] + spec["route"])
    for y in range(HEIGHT):
        t = y / HEIGHT
        r = int(FIELD[0] * (1 - t) + FIELD2[0] * t)
        g = int(FIELD[1] * (1 - t) + FIELD2[1] * t)
        b = int(FIELD[2] * (1 - t) + INK[2] * t)
        for x in range(WIDTH):
            n = ((x * 73 + y * 149 + seed % 97) % 17) - 8
            px[x, y] = (max(0, min(255, r + n // 3)), max(0, min(255, g + n // 3)), max(0, min(255, b + n // 4)))

    draw = ImageDraw.Draw(img)
    rounded_rect(draw, (28, 28, WIDTH - 28, HEIGHT - 28), 36, outline=LINE, width=4)
    rounded_rect(draw, (46, 46, WIDTH - 46, HEIGHT - 46), 28, outline=SLATE, width=2)

    f_brand = font(SERIF_BOLD, 28)
    f_brand_sub = font(SERIF_BOLD, 30)
    f_en = font(SANS_REG, 18)
    f_no = font(SANS_BOLD, 28)
    f_opt = font(SANS_BOLD, 26)
    f_name = font(SERIF_BOLD, 48)
    f_foot = font(SANS_REG, 22)

    draw.text((WIDTH / 2, 74), "百利國際文化交流中心 -", font=f_brand, fill=PAPER, anchor="mm")
    draw.text((WIDTH / 2, 106), "遊學小任務", font=f_brand_sub, fill=PAPER, anchor="mm")
    draw.text((WIDTH / 2, 138), "FIELDWORK LEARNING CLUB", font=f_en, fill=SOFT, anchor="mm")

    # route + number
    badge = f"{spec['route']} · {spec['no']}"
    draw.text((WIDTH / 2, 170), badge, font=f_no, fill=MIST, anchor="mm")
    if spec.get("option"):
        draw.text((WIDTH / 2, 202), spec["option"], font=f_opt, fill=FOG, anchor="mm")

    emblem_box = (80, 220, WIDTH - 80, 220 + 700)
    emblem_frame(draw, emblem_box, TEAL)
    inner = (emblem_box[0] + 20, emblem_box[1] + 20, emblem_box[2] - 20, emblem_box[3] - 20)
    motif_layer = draw_motif_layer(spec, inner)
    img.paste(motif_layer, (0, 0), motif_layer)
    draw = ImageDraw.Draw(img)

    f_name, name_size, lines = layout_name(draw, spec["visitPoint"], WIDTH - 170)
    avail_top, avail_bottom = 936, 1232
    step = int(name_size * 1.22)
    block = step * len(lines)
    y = avail_top + (avail_bottom - avail_top - block) / 2 + step / 2
    for line_text in lines:
        draw.text((WIDTH / 2, y), line_text, font=f_name, fill=PAPER, anchor="mm")
        y += step
    spec["_lines"] = lines
    spec["_size"] = name_size

    draw.text((WIDTH / 2, HEIGHT - 100), "對準此卡開鏡頭", font=f_foot, fill=SOFT, anchor="mm")
    draw.text((WIDTH / 2, HEIGHT - 70), "FIELDWORK LEARNING CLUB  ·  到了參訪點先用", font=font(SANS_REG, 16), fill=SLATE, anchor="mm")

    code = f"{spec['route']}-{spec['no']}-{spec['id'][:6].upper()}"
    draw.text((70, HEIGHT / 2), code, font=font(SANS_REG, 16), fill=SLATE, anchor="mm")
    for i in range(12):
        yy = 200 + i * 80
        draw.line((52, yy, 70, yy + (i % 3) * 8), fill=LINE, width=2)
        draw.line((WIDTH - 52, yy + 20, WIDTH - 70, yy + 20 + (i % 4) * 6), fill=LINE, width=2)
    return img

def load_orders():
    # from node module via exported stops + target ids file
    import subprocess
    raw = subprocess.check_output(
        ["node", "-e", "const t=require('./src/ar-targets'); console.log(JSON.stringify(t.AR_TARGET_ORDERS));"],
        cwd=str(ROOT),
    )
    return json.loads(raw)

def main():
    only = set(sys.argv[1:]) if len(sys.argv) > 1 else None
    orders = load_orders()
    stops = json.loads(STOPS_PATH.read_text(encoding="utf-8"))
    for route, ids in orders.items():
        if only and route not in only:
            continue
        if route == "N1" and not only:
            # keep existing hand-drawn N1 cards unless explicitly requested
            print(f"skip {route} (existing cards)")
            continue
        route_stops = stops[route]
        if len(route_stops) != len(ids):
            raise SystemExit(f"{route} stop/id mismatch {len(route_stops)} vs {len(ids)}")
        out_dir = ROOT / "public" / "ar" / route.lower() / "targets"
        out_dir.mkdir(parents=True, exist_ok=True)
        manifest = []
        for i, (sid, stop) in enumerate(zip(ids, route_stops)):
            spec = {
                "id": sid,
                "route": route,
                "index": i,
                "no": f"{i+1:02d}",
                "visitPoint": stop["visitPoint"],
                "option": stop.get("alternativeLabel") or "",
            }
            img = make_card(spec)
            dest = out_dir / f"{sid}.png"
            img.save(dest, "PNG", optimize=True)
            manifest.append({"id": sid, "file": f"{sid}.png", "visitPoint": spec["visitPoint"], "option": spec["option"], "no": spec["no"]})
            print(f"wrote {dest} ({dest.stat().st_size} bytes)")
        (out_dir / "index.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("index", out_dir / "index.json")

if __name__ == "__main__":
    main()
