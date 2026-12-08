#!/usr/bin/env python3
"""Build the savecolor.org share image and favicons.

Colors are the site blue (#0055AA) and gold (#FFD700) plus white.
Shapes, patterns, and text labels distinguish every mark, so the
image does not rely on red versus green.

Requires Pillow and Noto Sans KR (variable). The font is downloaded
next to this script on first run and is not committed.
"""

import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_PATH = Path(__file__).resolve().parent / ".fonts" / "NotoSansKR-VF.ttf"
FONT_URL = "https://github.com/google/fonts/raw/main/ofl/notosanskr/NotoSansKR%5Bwght%5D.ttf"

BLUE = (0, 85, 170)
BLUE_DEEP = (0, 53, 110)
GOLD = (255, 215, 0)
WHITE = (255, 255, 255)
INK = (26, 26, 26)


def ensure_font():
    if FONT_PATH.exists() and FONT_PATH.stat().st_size > 100_000:
        return
    FONT_PATH.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(FONT_URL, FONT_PATH)


def font(size, weight):
    face = ImageFont.truetype(str(FONT_PATH), size)
    face.set_variation_by_name(weight)
    return face


def text_size(draw, text, face):
    box = draw.textbbox((0, 0), text, font=face)
    return box[2] - box[0], box[3] - box[1]


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def striped_square(size, stripe=10):
    tile = Image.new("RGB", (size, size), BLUE)
    draw = ImageDraw.Draw(tile)
    # Diagonal white stripes. The pattern stays visible if gold and white
    # are hard to separate, and the square outline is a separate shape.
    span = size * 2
    for offset in range(-span, span, stripe * 2):
        draw.line([(offset, size), (offset + size, 0)], fill=WHITE, width=stripe // 2)
    draw.rounded_rectangle((1, 1, size - 2, size - 2), radius=8, outline=WHITE, width=4)
    return tile


def triangle(size, fill):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    pad = 4
    draw.polygon(
        [(size / 2, pad), (size - pad, size - pad), (pad, size - pad)],
        fill=fill,
    )
    return img


def draw_og():
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), BLUE)
    draw = ImageDraw.Draw(img)

    # Full-height gold bar: a shape, not only a color cue.
    draw.rectangle((0, 0, 22, h), fill=GOLD)

    # Large gold circle, clipped by the canvas, as a second luminance shape.
    draw.ellipse((860, -180, 1420, 380), fill=(255, 205, 0))

    footer_top = 538
    draw.rectangle((0, footer_top, w, h), fill=BLUE_DEEP)
    draw.rectangle((0, footer_top, 22, h), fill=GOLD)

    eyebrow = font(28, "Bold")
    title = font(108, "Black")
    line_a = font(34, "Medium")
    line_b = font(42, "Bold")
    chip = font(24, "Bold")
    foot = font(28, "Bold")
    card_title = font(26, "Black")
    card_row = font(24, "Bold")
    card_note = font(20, "Medium")

    x = 64
    draw.text((x, 58), "색각이상   ·   색맹   ·   색약", font=eyebrow, fill=GOLD)
    draw.text((x, 108), "다름색", font=title, fill=WHITE)

    a = "모두가 같은 색을 보지는 않지만,"
    b = "같은 기회를 누리는 세상"
    draw.text((x, 250), a, font=line_a, fill=WHITE)
    draw.text((x, 304), b, font=line_b, fill=WHITE)
    bw, _ = text_size(draw, b, line_b)
    draw.rectangle((x, 362, x + bw, 372), fill=GOLD)

    # Three mission marks: circle, striped square, triangle. Labels are text.
    marks = [
        ("circle", "정보의 접근성"),
        ("square", "제도의 평등"),
        ("triangle", "인식과 연대"),
    ]
    chip_y = 410
    chip_x = x
    for kind, label in marks:
        lw, _ = text_size(draw, label, chip)
        chip_w = 36 + 16 + lw + 22
        chip_h = 56
        draw.rounded_rectangle(
            (chip_x, chip_y, chip_x + chip_w, chip_y + chip_h),
            radius=28,
            fill=BLUE_DEEP,
        )
        mark_box = (chip_x + 16, chip_y + 14, chip_x + 16 + 28, chip_y + 14 + 28)
        if kind == "circle":
            draw.ellipse(mark_box, fill=GOLD)
        elif kind == "square":
            tile = striped_square(28, stripe=8)
            img.paste(tile, (mark_box[0], mark_box[1]))
        else:
            tri = triangle(28, WHITE)
            img.paste(tri, (mark_box[0], mark_box[1]), tri)
        draw.text((chip_x + 52, chip_y + 12), label, font=chip, fill=WHITE)
        chip_x += chip_w + 14

    # Right card explains the same marks in words, on a white field.
    card = (812, 78, 1148, 500)
    draw.rounded_rectangle(card, radius=28, fill=WHITE)
    draw.text((844, 106), "색만으로 구분하지 않습니다", font=card_title, fill=BLUE)

    rows = [
        ("circle", "노랑 원"),
        ("square", "빗금 사각형"),
        ("triangle", "흰 삼각형"),
    ]
    row_y = 176
    for kind, label in rows:
        if kind == "circle":
            draw.ellipse((848, row_y, 904, row_y + 56), fill=GOLD, outline=BLUE, width=5)
        elif kind == "square":
            tile = striped_square(56, stripe=12)
            img.paste(tile, (848, row_y))
        else:
            tri = triangle(56, BLUE)
            img.paste(tri, (848, row_y), tri)
        draw.text((924, row_y + 12), label, font=card_row, fill=INK)
        row_y += 84

    draw.text((844, 440), "모양 · 무늬 · 글자를 함께 씁니다", font=card_note, fill=BLUE_DEEP)

    draw.text((64, 568), "savecolor.org", font=foot, fill=WHITE)
    right = "설립 지지 서명"
    rw, _ = text_size(draw, right, foot)
    draw.text((w - 48 - rw, 568), right, font=foot, fill=GOLD)

    out = ROOT / "og-image.png"
    img.save(out, "PNG", optimize=True)
    return out


def draw_icon(size):
    img = Image.new("RGB", (size, size), BLUE)
    draw = ImageDraw.Draw(img)
    bar = max(4, round(size * 0.14))
    draw.rectangle((0, size - bar, size, size), fill=GOLD)
    # Corner circle only when there is room beside the syllable.
    if size >= 48:
        d = round(size * 0.22)
        m = round(size * 0.08)
        draw.ellipse((size - m - d, m, size - m, m + d), fill=GOLD, outline=WHITE, width=max(2, size // 48))
    face = font(int(size * 0.52), "Black")
    cx = size / 2
    cy = (size - bar) / 2
    draw.text((cx, cy), "다", font=face, fill=WHITE, anchor="mm")
    return img


def main():
    ensure_font()
    og = draw_og()
    icon180 = draw_icon(180)
    icon32 = draw_icon(32)
    icon180.save(ROOT / "apple-touch-icon.png", "PNG", optimize=True)
    icon32.save(ROOT / "favicon-32.png", "PNG", optimize=True)
    icon48 = draw_icon(48)
    icon48.save(
        ROOT / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )
    print(og)


if __name__ == "__main__":
    main()
