#!/usr/bin/env python3
"""Generate original N1 導覽卡 image targets for MindAR. Cool teal/green palette only."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

WIDTH, HEIGHT = 1024, 1360
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "ar" / "n1" / "targets"

SANS_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SANS_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
SERIF_BOLD = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"
HK = 4

# Cool teal / moss / ink. Avoid heavy gold.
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


def seed_points(slug, n, x0, y0, x1, y1):
    # Deterministic pseudo-random points unique to each slug
    pts = []
    h = 2166136261
    for ch in slug:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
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
                draw.line((x, y, x2, y2), fill=color + (0,), width=1)
                draw.line((x, y, x2, y2), fill=color, width=1)


def emblem_frame(draw, box, accent):
    x0, y0, x1, y1 = box
    rounded_rect(draw, box, 28, fill=DEEP, outline=accent, width=4)
    rounded_rect(draw, (x0 + 14, y0 + 14, x1 - 14, y1 - 14), 20, outline=LINE, width=2)
    # corner ticks
    tick, w = 28, 4
    c = accent
    for (x, y, dx, dy) in (
        (x0 + 28, y0 + 28, 1, 1),
        (x1 - 28, y0 + 28, -1, 1),
        (x0 + 28, y1 - 28, 1, -1),
        (x1 - 28, y1 - 28, -1, -1),
    ):
        draw.line((x, y, x + dx * tick, y), fill=c, width=w)
        draw.line((x, y, x, y + dy * tick), fill=c, width=w)


def draw_olympic(draw, box):
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    # Two abstract venue marks: a latticed oval and a rounded rectangle. Not a reconstruction.
    # lattice oval
    ox, oy, ow, oh = cx - 210, cy - 40, 200, 150
    draw.ellipse((ox, oy, ox + ow, oy + oh), outline=FOG, width=6)
    draw.ellipse((ox + 16, oy + 14, ox + ow - 16, oy + oh - 14), outline=SLATE, width=3)
    for i in range(-3, 4):
        draw.arc((ox + 8, oy + i * 16, ox + ow - 8, oy + oh - i * 16), 200, 340, fill=LINE, width=2)
        draw.arc((ox + 8, oy + i * 16, ox + ow - 8, oy + oh - i * 16), 20, 160, fill=MIST, width=2)
    for a in range(0, 180, 18):
        rad = math.radians(a)
        xA = ox + ow / 2 + math.cos(rad) * (ow / 2 - 8)
        yA = oy + oh / 2 + math.sin(rad) * (oh / 2 - 8)
        xB = ox + ow / 2 + math.cos(rad + math.pi) * (ow / 2 - 8)
        yB = oy + oh / 2 + math.sin(rad + math.pi) * (oh / 2 - 8)
        draw.line((xA, yA, xB, yB), fill=TEAL, width=2)
    # rounded rect "pool" with ripple lines
    rx, ry, rw, rh = cx + 20, cy - 20, 190, 130
    rounded_rect(draw, (rx, ry, rx + rw, ry + rh), 48, outline=FOG, width=6)
    for i in range(5):
        yy = ry + 28 + i * 18
        draw.arc((rx + 20, yy, rx + rw - 20, yy + 22), 200, 340, fill=LINE, width=3)
    # path connecting them
    draw.line((ox + ow - 8, cy + 30, rx + 8, cy + 30), fill=SLATE, width=4)
    # small park grid underfoot
    for i in range(7):
        draw.line((cx - 260 + i * 80, cy + 160, cx - 230 + i * 80, cy + 230), fill=MOSS, width=2)
    for j in range(4):
        draw.line((cx - 270, cy + 155 + j * 22, cx + 270, cy + 175 + j * 18), fill=MOSS_DARK, width=2)
    draw_constellation(draw, "olympic-park", (x0 + 40, y0 + 40, x1 - 40, cy - 80), SLATE, 4)


def draw_qianmen(draw, box):
    x0, y0, x1, y1 = box
    # street grid of old and new shop fronts, abstract rectangles
    lanes = [
        (x0 + 70, y0 + 90, 140, 220, 8),
        (x0 + 230, y0 + 70, 120, 250, 6),
        (x0 + 370, y0 + 110, 160, 200, 10),
        (x0 + 550, y0 + 80, 130, 240, 5),
        (x0 + 70, y0 + 340, 200, 160, 7),
        (x0 + 290, y0 + 360, 180, 150, 9),
        (x0 + 490, y0 + 330, 190, 180, 6),
    ]
    accents = [FOG, LINE, TEAL, SLATE, MIST, MOSS, PAPER]
    for i, (x, y, w, h, panes) in enumerate(lanes):
        rounded_rect(draw, (x, y, x + w, y + h), 10, fill=FIELD, outline=accents[i], width=3)
        # "new" vs "old" window rhythm
        pw = (w - 16) / panes
        for p in range(panes):
            px = x + 8 + p * pw
            draw.rectangle((px + 3, y + 16, px + pw - 3, y + h * 0.45), outline=LINE, width=2)
            if i % 2 == 0:
                draw.rectangle((px + 3, y + h * 0.52, px + pw - 3, y + h - 16), fill=MOSS_DARK, outline=TEAL, width=2)
            else:
                draw.polygon(
                    [(px + 3, y + h * 0.7), (px + pw / 2, y + h * 0.5), (px + pw - 3, y + h * 0.7), (px + pw - 3, y + h - 16), (px + 3, y + h - 16)],
                    outline=MIST,
                )
    # street line
    cy = (y0 + y1) / 2 + 40
    draw.line((x0 + 50, y1 - 80, x1 - 50, y1 - 80), fill=FOG, width=6)
    for i in range(12):
        sx = x0 + 70 + i * 55
        draw.rectangle((sx, y1 - 86, sx + 24, y1 - 74), fill=SLATE)
    draw_constellation(draw, "qianmen-wangfujing", (x0 + 80, y0 + 80, x1 - 80, y1 - 100), TEAL, 6)


def draw_juyongguan(draw, box):
    x0, y0, x1, y1 = box
    # stylized ridge and stepped path — not a wall reconstruction
    ridge = [
        (x0 + 40, y0 + 430),
        (x0 + 120, y0 + 300),
        (x0 + 200, y0 + 340),
        (x0 + 310, y0 + 180),
        (x0 + 400, y0 + 230),
        (x0 + 510, y0 + 90),
        (x0 + 600, y0 + 150),
        (x0 + 700, y0 + 120),
        (x1 - 40, y0 + 260),
        (x1 - 40, y1 - 60),
        (x0 + 40, y1 - 60),
    ]
    draw.polygon(ridge, fill=MOSS_DARK, outline=FOG)
    # contour lines
    for k, yoff in enumerate((40, 80, 130, 190, 260)):
        pts = []
        for i, (x, y) in enumerate(ridge[:-2]):
            if i >= 9:
                break
            pts.append((x, min(y + yoff + 12 * math.sin(i + k), y1 - 70)))
        if len(pts) > 1:
            draw.line(pts, fill=LINE if k % 2 == 0 else TEAL, width=3)
    # stepped path climbing
    sx, sy = x0 + 90, y1 - 90
    for i in range(14):
        w = 70 - i * 2
        draw.rectangle((sx, sy - 18, sx + w, sy), outline=MIST, width=3)
        sx += 36
        sy -= 28
        if i % 3 == 0:
            draw.ellipse((sx + w - 18, sy - 8, sx + w - 4, sy + 6), fill=SLATE)
    draw_constellation(draw, "juyongguan", (x0 + 50, y0 + 50, x1 - 50, y0 + 400), FOG, 10)


def draw_school(draw, box):
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    # abstract school window and open books
    rounded_rect(draw, (x0 + 80, y0 + 70, x1 - 80, y0 + 360), 16, outline=FOG, width=5)
    # 3x2 windows
    cols, rows = 4, 2
    grid_w, grid_h = x1 - x0 - 200, 240
    for r in range(rows):
        for c in range(cols):
            wx = x0 + 110 + c * (grid_w / cols)
            wy = y0 + 100 + r * (grid_h / rows)
            ww, wh = grid_w / cols - 18, grid_h / rows - 18
            rounded_rect(draw, (wx, wy, wx + ww, wy + wh), 6, fill=FIELD, outline=LINE, width=3)
            draw.line((wx + ww / 2, wy + 6, wx + ww / 2, wy + wh - 6), fill=SLATE, width=2)
            draw.line((wx + 6, wy + wh / 2, wx + ww - 6, wy + wh / 2), fill=SLATE, width=2)
    # two open books
    def book(bx, by, scale=1, flip=1):
        w, h = 150 * scale, 90 * scale
        draw.polygon(
            [(bx, by), (bx + flip * w, by + 10), (bx + flip * w, by + h), (bx, by + h - 8)],
            outline=FOG,
            fill=FIELD2,
        )
        for i in range(5):
            draw.line((bx + flip * 16, by + 18 + i * 14, bx + flip * (w - 16), by + 22 + i * 14), fill=MIST, width=2)
        draw.line((bx, by, bx, by + h - 8), fill=TEAL, width=4)

    book(x0 + 140, y0 + 420, 1.1, 1)
    book(x0 + 430, y0 + 430, 1.05, 1)
    # conversation dots
    for i, (x, y) in enumerate(((cx - 40, y0 + 620), (cx, y0 + 600), (cx + 50, y0 + 620))):
        r = 10 + i * 2
        draw.ellipse((x - r, y - r, x + r, y + r), fill=LINE if i != 1 else FOG)
    draw_constellation(draw, "local-primary-school", (x0 + 60, y0 + 400, x1 - 60, y1 - 50), SLATE, 5)


def draw_confucius(draw, box):
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    # courtyard of nested squares plus a stylized tree — not a temple reconstruction
    for i, s in enumerate((560, 440, 320, 200)):
        rounded_rect(
            draw,
            (cx - s / 2, y0 + 70 + i * 40, cx + s / 2, y0 + 70 + i * 40 + s * 0.7),
            8,
            outline=FOG if i % 2 == 0 else TEAL,
            width=4,
        )
    # axial path
    draw.rectangle((cx - 24, y0 + 90, cx + 24, y1 - 80), fill=MOSS_DARK, outline=LINE, width=2)
    # tree made of circles and forked branches
    tx, ty = cx + 160, y0 + 500
    draw.line((tx, ty + 140, tx, ty), fill=MIST, width=6)
    for ang, leng in ((-50, 90), (-20, 110), (25, 100), (55, 80), (-70, 60)):
        rad = math.radians(ang - 90)
        ex, ey = tx + math.cos(rad) * leng, ty + math.sin(rad) * leng
        draw.line((tx, ty + 20, ex, ey), fill=LINE, width=4)
        draw.ellipse((ex - 28, ey - 28, ex + 28, ey + 28), outline=TEAL, width=3)
        draw.ellipse((ex - 14, ey - 14, ex + 14, ey + 14), fill=MOSS)
    draw_constellation(draw, "confucius-guozijian", (x0 + 50, y0 + 50, x1 - 50, y1 - 50), SLATE, 7)


def draw_palace(draw, box):
    x0, y0, x1, y1 = box
    cx = (x0 + x1) / 2
    # nested courtyard geometry, axial but abstract. Not a palace model.
    widths = [640, 520, 400, 280, 160]
    y = y0 + 80
    for i, w in enumerate(widths):
        h = 90 if i < 4 else 130
        rounded_rect(draw, (cx - w / 2, y, cx + w / 2, y + h), 6, outline=FOG, width=3)
        # door-like gap
        gap = 28 + (4 - i) * 8
        draw.rectangle((cx - gap, y + h - 8, cx + gap, y + h + 18), fill=FIELD, outline=TEAL, width=3)
        # roof-like chevron (abstract, not dou-gong)
        draw.polygon(
            [(cx - w / 2 - 8, y + 8), (cx, y - 26), (cx + w / 2 + 8, y + 8)],
            outline=LINE,
        )
        # side rooms ticks
        for sx in (cx - w / 2 + 24, cx + w / 2 - 24):
            draw.line((sx, y + 16, sx, y + h - 16), fill=SLATE, width=2)
        y += h + 22
    # conservation corners: four small brackets like a frame being cared for
    for (x, y_) in ((x0 + 70, y0 + 80), (x1 - 70, y0 + 80), (x0 + 70, y1 - 80), (x1 - 70, y1 - 80)):
        draw.arc((x - 30, y_ - 30, x + 30, y_ + 30), 0, 270, fill=MIST, width=4)
        draw.ellipse((x - 6, y_ - 6, x + 6, y_ + 6), fill=TEAL)
    draw_constellation(draw, "palace-museum", (x0 + 80, y0 + 60, x1 - 80, y1 - 60), MOSS, 6)


def draw_zhoukoudian(draw, box):
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    # spiral "fossil" and layered strata. Abstract.
    # strata bands
    for i in range(8):
        yy = y0 + 80 + i * 70
        amp = 18 + i * 3
        pts = []
        for x in range(int(x0 + 50), int(x1 - 50), 8):
            pts.append((x, yy + math.sin((x + i * 40) / 46) * amp))
        draw.line(pts, fill=LINE if i % 2 == 0 else TEAL, width=4)
    # spiral
    pts = []
    for a in range(0, 760, 8):
        rad = math.radians(a)
        r = 20 + a * 0.22
        pts.append((cx + math.cos(rad) * r, cy - 20 + math.sin(rad) * r * 0.72))
    draw.line(pts, fill=FOG, width=5)
    for a in range(40, 760, 70):
        rad = math.radians(a)
        r = 20 + a * 0.22
        x, y = cx + math.cos(rad) * r, cy - 20 + math.sin(rad) * r * 0.72
        draw.ellipse((x - 7, y - 7, x + 7, y + 7), fill=SLATE, outline=MIST, width=2)
    draw_constellation(draw, "zhoukoudian", (x0 + 60, y0 + 60, x1 - 60, y1 - 60), MIST, 5)


def draw_archaeology(draw, box):
    x0, y0, x1, y1 = box
    # layered shards / timeline stepping stones, not artefacts copied from a museum
    items = []
    y = y0 + 90
    for i in range(6):
        x = x0 + 90 + (i % 2) * 280
        w, h = 320, 90
        items.append((x, y, w, h, i))
        y += 100
    for x, y, w, h, i in items:
        # irregular shard
        pts = [
            (x + 10, y + 20),
            (x + w * 0.3, y + 4),
            (x + w * 0.7, y + 12),
            (x + w - 8, y + 28),
            (x + w - 16, y + h - 8),
            (x + w * 0.55, y + h - 4),
            (x + w * 0.2, y + h - 14),
            (x + 8, y + h * 0.6),
        ]
        if i % 2:
            pts = [(px + 40, py) for px, py in pts]
        draw.polygon(pts, outline=FOG, fill=FIELD)
        # scratch marks unique per row
        for k in range(4 + i):
            sx = x + 40 + k * 40
            draw.line((sx, y + 30, sx + 18, y + h - 24), fill=LINE, width=2)
        # sequence number bar
        draw.rectangle((x + 16, y + 16, x + 48, y + 48), outline=TEAL, width=3)
    # connecting path of arrows (timeline)
    for i in range(5):
        ax = x0 + 400
        ay = y0 + 160 + i * 100
        draw.line((ax, ay, ax, ay + 40), fill=MIST, width=3)
        draw.polygon([(ax - 8, ay + 32), (ax + 8, ay + 32), (ax, ay + 48)], fill=FOG)
    draw_constellation(draw, "archaeology-museum", (x0 + 50, y0 + 50, x1 - 50, y1 - 50), SLATE, 6)


def draw_natural(draw, box):
    x0, y0, x1, y1 = box
    # specimen cards: abstract comparative silhouettes, not a dinosaur reconstruction
    cards = [
        (x0 + 70, y0 + 80, 280, 260, "A"),
        (x0 + 400, y0 + 80, 280, 260, "B"),
        (x0 + 70, y0 + 380, 280, 260, "C"),
        (x0 + 400, y0 + 380, 280, 260, "D"),
    ]
    for i, (x, y, w, h, label) in enumerate(cards):
        rounded_rect(draw, (x, y, x + w, y + h), 14, fill=FIELD2, outline=FOG, width=3)
        draw.rectangle((x + 16, y + 16, x + 56, y + 56), outline=TEAL, width=3)
        # different abstract specimen
        cx, cy = x + w / 2, y + h / 2 + 10
        if i == 0:
            # rib-like arcs
            for k in range(7):
                draw.arc((cx - 80, cy - 70 + k * 8, cx + 80, cy + 70 + k * 8), 200, 340, fill=LINE, width=3)
            draw.line((cx, cy - 80, cx, cy + 70), fill=MIST, width=4)
        elif i == 1:
            # leaf venation
            draw.ellipse((cx - 70, cy - 90, cx + 70, cy + 90), outline=TEAL, width=4)
            draw.line((cx, cy - 88, cx, cy + 88), fill=FOG, width=3)
            for a in range(-60, 70, 20):
                rad = math.radians(a)
                draw.line((cx, cy, cx + math.sin(rad) * 66, cy - math.cos(rad) * 80), fill=LINE, width=2)
        elif i == 2:
            # bone-simple figure-8, generic helper
            draw.ellipse((cx - 50, cy - 80, cx + 50, cy - 10), outline=FOG, width=4)
            draw.ellipse((cx - 40, cy - 10, cx + 40, cy + 70), outline=LINE, width=4)
            draw.rectangle((cx - 12, cy - 16, cx + 12, cy + 8), fill=SLATE)
        else:
            # branching corals / habitat
            for ang, leng in ((-80, 90), (-30, 110), (20, 100), (70, 85), (0, 70)):
                rad = math.radians(ang - 90)
                draw.line((cx, cy + 50, cx + math.cos(rad) * leng, cy + 50 + math.sin(rad) * leng), fill=MIST, width=4)
                ex = cx + math.cos(rad) * leng
                ey = cy + 50 + math.sin(rad) * leng
                draw.ellipse((ex - 10, ey - 10, ex + 10, ey + 10), fill=TEAL)
    draw_constellation(draw, "natural-history", (x0 + 50, y0 + 50, x1 - 50, y1 - 50), SLATE, 4)


def draw_botanical(draw, box):
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + 20
    # many distinct leaves and branching — original silhouettes
    def leaf(x, y, ang, size, outline, fill=None):
        rad = math.radians(ang)
        dx, dy = math.cos(rad), math.sin(rad)
        px, py = -dy, dx
        tip = (x + dx * size, y + dy * size)
        left = (x + dx * size * 0.45 + px * size * 0.28, y + dy * size * 0.45 + py * size * 0.28)
        right = (x + dx * size * 0.45 - px * size * 0.28, y + dy * size * 0.45 - py * size * 0.28)
        draw.polygon([ (x, y), left, tip, right ], outline=outline)
        draw.line((x, y, tip[0], tip[1]), fill=outline, width=2)
        # veins
        for t in (0.3, 0.5, 0.7):
            mx = x + dx * size * t
            my = y + dy * size * t
            draw.line((mx, my, mx + px * size * 0.16, my + py * size * 0.16), fill=LINE, width=1)
            draw.line((mx, my, mx - px * size * 0.16, my - py * size * 0.16), fill=LINE, width=1)

    # main stem
    draw.line((cx, y1 - 70, cx, y0 + 80), fill=FOG, width=6)
    specs = [
        (cx, y0 + 120, -70, 140, FOG),
        (cx, y0 + 140, -110, 120, TEAL),
        (cx, y0 + 200, 75, 150, MIST),
        (cx, y0 + 220, 115, 110, LINE),
        (cx, y0 + 300, -80, 160, FOG),
        (cx, y0 + 330, 70, 170, TEAL),
        (cx, y0 + 420, -100, 130, SLATE),
        (cx, y0 + 450, 95, 140, MIST),
        (cx, y0 + 530, -60, 120, LINE),
        (cx, y0 + 560, 55, 110, FOG),
        (cx - 160, y0 + 260, -140, 90, TEAL),
        (cx + 150, y0 + 400, 30, 90, SLATE),
    ]
    for x, y, ang, size, col in specs:
        leaf(x, y, ang, size, col)
    # soil / ground line
    pts = []
    for x in range(int(x0 + 40), int(x1 - 40), 10):
        pts.append((x, y1 - 70 + math.sin(x / 30) * 8))
    draw.line(pts, fill=MOSS, width=5)
    draw_constellation(draw, "botanical-garden", (x0 + 40, y0 + 40, x1 - 40, y1 - 40), SLATE, 8)


EMBLEMS = {
    "olympic-park": draw_olympic,
    "qianmen-wangfujing": draw_qianmen,
    "juyongguan": draw_juyongguan,
    "local-primary-school": draw_school,
    "confucius-guozijian": draw_confucius,
    "palace-museum": draw_palace,
    "zhoukoudian": draw_zhoukoudian,
    "archaeology-museum": draw_archaeology,
    "natural-history": draw_natural,
    "botanical-garden": draw_botanical,
}

CARDS = [
    {"id": "olympic-park", "no": "01", "visitPoint": "奧林匹克公園*（外觀鳥巢及水立方）", "option": ""},
    {"id": "qianmen-wangfujing", "no": "02", "visitPoint": "前門大街／王府井", "option": ""},
    {"id": "juyongguan", "no": "03", "visitPoint": "居庸關長城", "option": ""},
    {"id": "local-primary-school", "no": "04", "visitPoint": "當地一間小學", "option": "選項一"},
    {"id": "confucius-guozijian", "no": "05", "visitPoint": "孔廟和國子監博物館", "option": "選項二"},
    {"id": "palace-museum", "no": "06", "visitPoint": "北京故宮博物院", "option": ""},
    {"id": "zhoukoudian", "no": "07", "visitPoint": "周口店遺址博物館", "option": "選項一"},
    {"id": "archaeology-museum", "no": "08", "visitPoint": "中國考古博物館", "option": "選項二"},
    {"id": "natural-history", "no": "09", "visitPoint": "北京自然博物館", "option": "選項一"},
    {"id": "botanical-garden", "no": "10", "visitPoint": "北京植物園", "option": "選項二"},
]


def make_card(spec):
    img = Image.new("RGB", (WIDTH, HEIGHT), FIELD)
    # subtle vertical gradient
    px = img.load()
    for y in range(HEIGHT):
        t = y / HEIGHT
        r = int(FIELD[0] * (1 - t) + FIELD2[0] * t)
        g = int(FIELD[1] * (1 - t) + FIELD2[1] * t)
        b = int(FIELD[2] * (1 - t) + INK[2] * t)
        for x in range(WIDTH):
            # faint grain
            n = ((x * 73 + y * 149 + ord(spec["id"][0]) * 13) % 17) - 8
            px[x, y] = (max(0, min(255, r + n // 3)), max(0, min(255, g + n // 3)), max(0, min(255, b + n // 4)))

    draw = ImageDraw.Draw(img)
    # outer frames
    rounded_rect(draw, (28, 28, WIDTH - 28, HEIGHT - 28), 36, outline=LINE, width=4)
    rounded_rect(draw, (46, 46, WIDTH - 46, HEIGHT - 46), 28, outline=SLATE, width=2)

    # top brand
    f_brand = font(SERIF_BOLD, 28)
    f_brand_sub = font(SERIF_BOLD, 30)
    f_en = font(SANS_REG, 18)
    f_no = font(SANS_BOLD, 28)
    f_opt = font(SANS_BOLD, 26)
    f_name = font(SERIF_BOLD, 52)
    f_foot = font(SANS_REG, 22)

    draw.text((WIDTH / 2, 74), "百利國際文化交流中心 -", font=f_brand, fill=PAPER, anchor="mm")
    draw.text((WIDTH / 2, 106), "遊學小任務", font=f_brand_sub, fill=PAPER, anchor="mm")
    draw.text((WIDTH / 2, 136), "N1  現場導覽卡", font=f_en, fill=SOFT, anchor="mm")
    # index badge
    rounded_rect(draw, (70, 72, 150, 132), 12, outline=FOG, width=3)
    draw.text((110, 102), spec["no"], font=f_no, fill=FOG, anchor="mm")

    if spec["option"]:
        rounded_rect(draw, (WIDTH - 220, 74, WIDTH - 70, 130), 12, fill=MOSS_DARK, outline=LINE, width=2)
        draw.text((WIDTH - 145, 102), spec["option"], font=f_opt, fill=PAPER, anchor="mm")

    # emblem
    emblem_box = (80, 170, WIDTH - 80, 170 + 760)
    emblem_frame(draw, emblem_box, TEAL)
    EMBLEMS[spec["id"]](draw, (emblem_box[0] + 20, emblem_box[1] + 20, emblem_box[2] - 20, emblem_box[3] - 20))

    # stop name
    name_top = 980
    lines = wrap_text(draw, spec["visitPoint"], f_name, WIDTH - 160)
    y = name_top
    for line in lines:
        draw.text((WIDTH / 2, y), line, font=f_name, fill=PAPER, anchor="mm")
        y += 66

    draw.text((WIDTH / 2, HEIGHT - 100), "對準此卡開鏡頭", font=f_foot, fill=SOFT, anchor="mm")
    draw.text((WIDTH / 2, HEIGHT - 70), "FIELDWORK LEARNING CLUB  ·  到了參訪點先用", font=font(SANS_REG, 16), fill=SLATE, anchor="mm")

    # unique side codes (help feature points and identification)
    code = f"N1-{spec['no']}-{spec['id'][:6].upper()}"
    draw.text((70, HEIGHT / 2), code, font=font(SANS_REG, 16), fill=SLATE, anchor="mm")
    # rotate-like extra marks on sides via small hashes
    for i in range(12):
        yy = 200 + i * 80
        draw.line((52, yy, 70, yy + (i % 3) * 8), fill=LINE, width=2)
        draw.line((WIDTH - 52, yy + 20, WIDTH - 70, yy + 20 + (i % 4) * 6), fill=LINE, width=2)

    return img


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []
    for spec in CARDS:
        img = make_card(spec)
        dest = OUT_DIR / f"{spec['id']}.png"
        img.save(dest, "PNG", optimize=True)
        manifest.append((spec, dest, dest.stat().st_size))
        print(f"wrote {dest} ({dest.stat().st_size} bytes)")
    # index list for the compiler
    list_path = OUT_DIR / "index.json"
    import json
    list_path.write_text(
        json.dumps(
            [{"id": s["id"], "file": f"{s['id']}.png", "visitPoint": s["visitPoint"], "option": s["option"], "no": s["no"]} for s in CARDS],
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print("index", list_path)


if __name__ == "__main__":
    main()
