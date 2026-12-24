#!/usr/bin/env python3
"""Generate original 導覽卡 image targets for MindAR across 同根同心 routes."""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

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

def draw_generated(draw, box, slug, route_code, index):
    """Deterministic abstract emblem unique per slug. Not a photo or third-party copy."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    h = seed_u32(f"{route_code}:{slug}:{index}")
    family = h % 10
    accent = [TEAL, MOSS, SLATE, FOG, MIST, LINE][h % 6]
    draw_constellation(draw, slug, (x0 + 40, y0 + 40, x1 - 40, y1 - 40), SLATE, 4 + (h % 8))

    if family == 0:
        # nested rounded frames with offset doors
        for i in range(5):
            inset = 40 + i * 55
            rounded_rect(draw, (x0 + inset, y0 + inset, x1 - inset, y1 - inset), 12 + i, outline=accent if i % 2 == 0 else FOG, width=3)
            gap = 20 + i * 6
            draw.rectangle((cx - gap, y1 - inset - 8, cx + gap, y1 - inset + 16), fill=FIELD, outline=TEAL, width=2)
    elif family == 1:
        # spiral with beads
        pts = []
        for a in range(0, 820, 7):
            rad = math.radians(a + (h % 40))
            r = 18 + a * 0.20
            pts.append((cx + math.cos(rad) * r, cy + math.sin(rad) * r * 0.78))
        draw.line(pts, fill=FOG, width=5)
        for a in range(30, 820, 55):
            rad = math.radians(a + (h % 40))
            r = 18 + a * 0.20
            x, y = cx + math.cos(rad) * r, cy + math.sin(rad) * r * 0.78
            draw.ellipse((x - 6, y - 6, x + 6, y + 6), fill=accent, outline=MIST, width=2)
    elif family == 2:
        # wave strata
        for i in range(9):
            yy = y0 + 70 + i * 68
            amp = 12 + (i + h % 5) * 3
            pts = []
            for x in range(int(x0 + 50), int(x1 - 50), 8):
                pts.append((x, yy + math.sin((x + i * 35 + h % 90) / 42) * amp))
            draw.line(pts, fill=LINE if i % 2 == 0 else accent, width=4)
    elif family == 3:
        # radial spokes + rings
        for ring in range(3, 8):
            rr = 40 + ring * 38
            draw.ellipse((cx - rr, cy - rr * 0.85, cx + rr, cy + rr * 0.85), outline=FOG if ring % 2 else accent, width=3)
        for a in range(0, 360, 15 + (h % 10)):
            rad = math.radians(a)
            draw.line((cx, cy, cx + math.cos(rad) * 280, cy + math.sin(rad) * 240), fill=LINE, width=2)
    elif family == 4:
        # mosaic shards
        y = y0 + 80
        for i in range(7):
            x = x0 + 70 + (i % 2) * 260 + (h % 40)
            w, hh = 300, 85
            pts = [
                (x + 8, y + 18),
                (x + w * 0.35, y + 4),
                (x + w * 0.72, y + 14),
                (x + w - 10, y + 30),
                (x + w - 18, y + hh - 8),
                (x + w * 0.5, y + hh - 4),
                (x + 12, y + hh * 0.55),
            ]
            draw.polygon(pts, outline=FOG, fill=FIELD)
            for k in range(3 + (i + h) % 4):
                sx = x + 36 + k * 42
                draw.line((sx, y + 28, sx + 16, y + hh - 22), fill=LINE, width=2)
            y += 90
    elif family == 5:
        # branching tree / habitat
        draw.line((cx, y1 - 60, cx, y0 + 90), fill=FOG, width=6)
        for i, (ang, leng) in enumerate([(-70, 130), (-25, 150), (20, 140), (65, 120), (-100, 90), (95, 95), (0, 110), (-45, 100)]):
            rad = math.radians(ang - 90 + (h % 13))
            length = leng + (h % 30)
            ex = cx + math.cos(rad) * length
            ey = y0 + 220 + i * 18 + math.sin(rad) * length * 0.2
            draw.line((cx, y0 + 200 + i * 25, ex, ey), fill=accent if i % 2 else MIST, width=4)
            draw.ellipse((ex - 16, ey - 16, ex + 16, ey + 16), outline=TEAL, width=3)
    elif family == 6:
        # lattice oval + rect pair
        ox, oy, ow, oh = cx - 220, cy - 60, 200, 160
        draw.ellipse((ox, oy, ox + ow, oy + oh), outline=FOG, width=6)
        for i in range(-4, 5):
            draw.arc((ox + 10, oy + i * 14, ox + ow - 10, oy + oh - i * 14), 200, 340, fill=LINE, width=2)
        rx, ry, rw, rh = cx + 10, cy - 70, 210, 170
        rounded_rect(draw, (rx, ry, rx + rw, ry + rh), 28, outline=accent, width=5)
        for i in range(6):
            draw.line((rx + 20, ry + 30 + i * 22, rx + rw - 20, ry + 30 + i * 22), fill=MIST, width=2)
    elif family == 7:
        # stacked chevrons / roofs
        y = y0 + 100
        for i, w in enumerate([620, 520, 420, 320, 220, 140]):
            draw.polygon([(cx - w / 2, y + 50), (cx, y), (cx + w / 2, y + 50)], outline=FOG if i % 2 else accent)
            rounded_rect(draw, (cx - w / 2 + 20, y + 50, cx + w / 2 - 20, y + 110), 6, outline=LINE, width=2)
            y += 95
    elif family == 8:
        # circle pack
        pts = seed_points(slug + "-pack", 22, x0 + 80, y0 + 80, x1 - 80, y1 - 80)
        for i, (x, y) in enumerate(pts):
            r = 18 + (i * 7 + h) % 42
            draw.ellipse((x - r, y - r, x + r, y + r), outline=accent if i % 2 else FOG, width=3)
            if i % 3 == 0:
                draw.ellipse((x - r / 2, y - r / 2, x + r / 2, y + r / 2), fill=MOSS_DARK)
    else:
        # bridge / arch sequence
        for i in range(5):
            ax = x0 + 90 + i * 150
            ay = cy + 40
            draw.arc((ax, ay - 120, ax + 140, ay + 80), 200, 340, fill=accent, width=6)
            draw.line((ax + 10, ay + 40, ax + 10, ay + 160), fill=LINE, width=4)
            draw.line((ax + 130, ay + 40, ax + 130, ay + 160), fill=LINE, width=4)
        draw.line((x0 + 70, cy + 200, x1 - 70, cy + 200), fill=FOG, width=5)
        for i in range(8):
            x = x0 + 100 + i * 95
            draw.rectangle((x, cy + 80, x + 40, cy + 200), outline=MIST, width=2)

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
    draw_generated(draw, inner, spec["id"], spec["route"], spec["index"])

    name_top = 960
    lines = wrap_text(draw, spec["visitPoint"], f_name, WIDTH - 160)
    # shrink if too many lines
    if len(lines) > 3:
        f_name = font(SERIF_BOLD, 40)
        lines = wrap_text(draw, spec["visitPoint"], f_name, WIDTH - 160)
    y = name_top
    for line in lines[:4]:
        draw.text((WIDTH / 2, y), line, font=f_name, fill=PAPER, anchor="mm")
        y += 58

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
