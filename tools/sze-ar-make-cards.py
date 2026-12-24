#!/usr/bin/env python3
"""深圳經濟與歷史文化探索之旅 (2026/27) 現場 AR 導覽卡。
沿用 tools/ar-make-cards.py 的卡片版式與線稿畫法（深青底、淺色線稿），
為三個參訪點各畫一幅原創線稿：三趟快車博物館、南頭古城、大型書店。"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cards", ROOT / "tools" / "ar-make-cards.py")
cards = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cards)

from importlib import import_module  # noqa: E402

line, rect, poly, circ, arc, roof = cards.line, cards.rect, cards.poly, cards.circ, cards.arc, cards.roof
FOG, MIST, LINE, FIELD2, INK, MOSS, MOSS_DARK, TEAL = (
    cards.FOG, cards.MIST, cards.LINE, cards.FIELD2, cards.INK, cards.MOSS, cards.MOSS_DARK, cards.TEAL)
tree, ground = cards.tree, cards.ground


def train_museum(k):
    # 鐵軌
    line(k, [(-370, 200), (370, 200)], fill=FOG, width=5)
    line(k, [(-350, 240), (350, 240)], fill=FOG, width=5)
    for i, x in enumerate(range(-320, 340, 70)):
        line(k, [(x, 192), (x - 8, 248)], fill=LINE, width=4)
    # 車身
    rect(k, -300, -120, 120, 200, outline=FOG, fill=MOSS_DARK, width=5)
    poly(k, [(120, -20), (250, -20), (280, 20), (280, 200), (120, 200)], outline=FOG, fill=FIELD2, width=5)
    # 車窗
    rect(k, -260, -90, -150, 0, outline=MIST, fill=FIELD2, width=3)
    rect(k, -120, -90, -10, 0, outline=MIST, fill=FIELD2, width=3)
    # 鍋爐環
    line(k, [(180, -18), (180, 200)], fill=LINE, width=3)
    line(k, [(230, 0), (230, 200)], fill=LINE, width=3)
    # 煙囪
    rect(k, 190, -80, 240, -20, outline=FOG, fill=INK, width=4)
    # 車頭燈
    circ(k, 258, 60, 16, outline=MIST, fill=TEAL, width=3)
    # 車輪
    for cx, r in ((-190, 52), (-40, 52), (210, 42)):
        circ(k, cx, 200, r, outline=MIST, fill=FIELD2, width=5)
        circ(k, cx, 200, 10, outline=MIST, fill=MOSS, width=3)
    line(k, [(-190, 200), (-40, 200)], fill=MIST, width=4)
    # 車頂
    line(k, [(-320, -120), (140, -120)], fill=MIST, width=7)
    # 號誌燈
    line(k, [(-330, 200), (-330, -230)], fill=LINE, width=5)
    circ(k, -330, -230, 20, outline=MIST, fill=MOSS, width=3)
    circ(k, -330, -180, 20, outline=MIST, fill=FIELD2, width=3)
    # 蒸汽
    for dx, dy, r in ((215, -120, 18), (240, -160, 24), (215, -205, 28)):
        circ(k, dx, dy, r, outline=LINE, width=3)


def nantou_city(k):
    # 城牆
    rect(k, -370, 20, 370, 260, outline=FOG, fill=FIELD2, width=5)
    for x in range(-370, 350, 46):
        if -170 < x < 150:
            continue
        rect(k, x, -6, x + 24, 20, outline=FOG, fill=FIELD2, width=3)
    for y in (100, 180):
        line(k, [(-370, y), (370, y)], fill=LINE, width=3)
    for x in (-290, -220, 220, 300):
        line(k, [(x, 20), (x, 100)], fill=LINE, width=3)
        line(k, [(x + 35, 100), (x + 35, 180)], fill=LINE, width=3)
    # 城樓
    rect(k, -170, -120, 170, 20, outline=FOG, fill=MOSS_DARK, width=4)
    for x in (-110, 0, 110):
        rect(k, x - 20, -95, x + 20, -30, outline=LINE, width=3)
    roof(k, 0, -120, 420, 100)
    rect(k, -110, -230, 110, -190, outline=FOG, fill=MOSS_DARK, width=4)
    roof(k, 0, -230, 300, 80, color=LINE)
    # 城門
    rect(k, -65, 140, 65, 260, outline=MIST, fill=INK, width=4)
    arc(k, -65, 80, 65, 200, 180, 360, fill=MIST, width=4)
    ground(k, 260)
    tree(k, -310, 260, 120, 44)
    tree(k, 315, 260, 120, 42)


def bookstore(k):
    # 書架
    rect(k, -350, -260, 350, 150, outline=FOG, fill=FIELD2, width=5)
    line(k, [(-350, -125), (350, -125)], fill=FOG, width=4)
    line(k, [(-350, 10), (350, 10)], fill=FOG, width=4)
    # 上層書
    x = -325
    heights = [110, 96, 116, 90, 104, 112, 94, 108, 100, 114, 92]
    for i, h in enumerate(heights):
        w = 34 + (i % 3) * 6
        if i == 3:
            poly(k, [(x, -135), (x + 18, -135 - h), (x + 18 + w, -128 - h), (x + w, -135)], outline=MIST, fill=MOSS_DARK if i % 2 else MOSS, width=3)
        else:
            rect(k, x, -135 - h, x + w, -135, outline=MIST, fill=MOSS_DARK if i % 2 else MOSS, width=3)
        x += w + 12
    # 中層書
    x = -325
    for i in range(6):
        w = 36 + (i % 2) * 8
        rect(k, x, -2 - (92 + (i % 3) * 8), x + w, -2, outline=MIST, fill=MOSS if i % 2 else MOSS_DARK, width=3)
        x += w + 12
    x = 110
    for i in range(5):
        w = 34 + (i % 3) * 6
        rect(k, x, -2 - (90 + (i % 2) * 12), x + w, -2, outline=MIST, fill=MOSS_DARK if i % 2 else MOSS, width=3)
        x += w + 12
    # 下層書
    x = -325
    for i in range(4):
        w = 36
        rect(k, x, 138 - (96 + (i % 2) * 10), x + w, 138, outline=MIST, fill=MOSS if i % 2 else MOSS_DARK, width=3)
        x += w + 12
    x = 190
    for i in range(3):
        w = 38
        rect(k, x, 138 - (94 + (i % 2) * 10), x + w, 138, outline=MIST, fill=MOSS_DARK if i % 2 else MOSS, width=3)
        x += w + 12
    # 前景打開的書
    cards.open_book(k, 0, 215, 300, 100, color=MIST)


cards.MOTIFS.update({
    ("SZE", "three-express-museum"): train_museum,
    ("SZE", "nantou-ancient-city"): nantou_city,
    ("SZE", "large-bookstore"): bookstore,
})

STOPS = [
    ("three-express-museum", "三趟快車博物館"),
    ("nantou-ancient-city", "南頭古城*"),
    ("large-bookstore", "大型書店"),
]


def main():
    out_dir = ROOT / "public" / "ar" / "sze" / "targets"
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = []
    for i, (sid, name) in enumerate(STOPS):
        spec_card = {"id": sid, "route": "SZE", "index": i, "no": f"{i+1:02d}", "visitPoint": name, "option": ""}
        img = cards.make_card(spec_card)
        dest = out_dir / f"{sid}.png"
        img.save(dest, "PNG", optimize=True)
        manifest.append({"id": sid, "file": f"{sid}.png", "visitPoint": name, "option": "", "no": spec_card["no"]})
        print("wrote", dest, spec_card.get("_lines"))
    (out_dir / "index.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
