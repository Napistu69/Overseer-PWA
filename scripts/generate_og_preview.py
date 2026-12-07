#!/usr/bin/env python3
"""Rebuild the 1200x630 link-preview card from the existing TT emblem.

The emblem is taken from the previous preview and placed above a rounded
dark card. The quote matches the Weaver's reference: italic serif, a
left-to-right coral-orange-gold-green gradient, and a white attribution
with the Devanagari om drawn from a font that actually contains it.

Run from the repo root:
  python3 scripts/generate_og_preview.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "static/images/ogpreview_tt-emblem_graded-ground_1200x630.jpg"
OUTPUT = ROOT / "static/images/ogpreview_tt-emblem_enlightenment-v2_1200x630.jpg"

WIDTH = 1200
HEIGHT = 630
QUOTE = "“There is no greater high… than Enlightenment.”"
ATTR_LATIN = "~ Napištu "
ATTR_OM = "ॐ"

SERIF_ITALIC = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
SANS = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
DEVANAGARI = "/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Regular.ttf"

# Sampled from the reference card, left to right across the quote.
GRADIENT = (
    (0.00, (255, 97, 60)),
    (0.22, (244, 131, 64)),
    (0.48, (254, 183, 70)),
    (0.72, (209, 217, 81)),
    (1.00, (141, 218, 91)),
)
CARD = (26, 36, 32)
WHITE = (255, 255, 255)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient_color(t):
    t = max(0.0, min(1.0, t))
    for i in range(len(GRADIENT) - 1):
        t0, c0 = GRADIENT[i]
        t1, c1 = GRADIENT[i + 1]
        if t <= t1 or i == len(GRADIENT) - 2:
            span = t1 - t0 or 1
            return lerp(c0, c1, (t - t0) / span)
    return GRADIENT[-1][1]


def emblem_box(image):
    """The black square that holds the glyph, not the brown ground around it."""
    pixels = image.load()
    width, height = image.size
    min_x, min_y, max_x, max_y = width, height, 0, 0
    for y in range(height):
        for x in range(width):
            r, g, b = pixels[x, y]
            peak = max(r, g, b)
            if peak > 80 and peak - min(r, g, b) > 35:
                min_x = min(min_x, x)
                min_y = min(min_y, y)
                max_x = max(max_x, x)
                max_y = max(max_y, y)
    left = max(0, min_x - 30)
    top = max(0, min_y - 30)
    right = min(width - 1, max_x + 30)
    bottom = min(height - 1, max_y + 30)
    box_l, box_t, box_r, box_b = right, bottom, left, top
    for y in range(top, bottom + 1):
        for x in range(left, right + 1):
            r, g, b = pixels[x, y]
            peak = max(r, g, b)
            saturated = peak > 80 and peak - min(r, g, b) > 35
            if saturated or r + g + b < 12:
                box_l = min(box_l, x)
                box_t = min(box_t, y)
                box_r = max(box_r, x)
                box_b = max(box_b, y)
    return (box_l, box_t, box_r + 1, box_b + 1)


def fit_font(text, path, max_width, start):
    size = start
    while size > 18:
        font = ImageFont.truetype(path, size)
        if font.getlength(text) <= max_width:
            return font
        size -= 1
    return ImageFont.truetype(path, size)


def text_mask(text, font, fill=255):
    probe = ImageDraw.Draw(Image.new("L", (1, 1)))
    left, top, right, bottom = probe.textbbox((0, 0), text, font=font)
    width = right - left
    height = bottom - top
    mask = Image.new("L", (width, height), 0)
    ImageDraw.Draw(mask).text((-left, -top), text, font=font, fill=fill)
    return mask, left, top


def paint_gradient_text(canvas, text, font, origin):
    mask, left, top = text_mask(text, font)
    gradient = Image.new("RGBA", mask.size)
    pixels = gradient.load()
    width = mask.size[0] or 1
    for x in range(mask.size[0]):
        color = gradient_color(x / (width - 1 if width > 1 else 1))
        for y in range(mask.size[1]):
            pixels[x, y] = (*color, 255)
    gradient.putalpha(mask)
    canvas.alpha_composite(gradient, (origin[0] - left, origin[1] - top))
    return mask.size


def rounded_card(canvas, box, radius, fill):
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(overlay).rounded_rectangle(box, radius=radius, fill=(*fill, 255))
    canvas.alpha_composite(overlay)


def graded_ground(source):
    """Keep the vignette and paint out the emblem with the side ground."""
    ground = source.copy()
    pixels = ground.load()
    box = emblem_box(source)
    # Cover a little past the emblem so the black square does not remain.
    left = max(0, box[0] - 36)
    right = min(source.width, box[2] + 36)
    top = max(0, box[1] - 24)
    bottom = min(source.height, box[3] + 24)
    for y in range(top, bottom):
        edge_l = source.getpixel((24, y))
        edge_r = source.getpixel((source.width - 25, y))
        for x in range(left, right):
            t = (x - left) / max(1, right - left - 1)
            pixels[x, y] = lerp(edge_l, edge_r, t)
    return ground


def main():
    source = Image.open(SOURCE).convert("RGB")
    if source.size != (WIDTH, HEIGHT):
        raise SystemExit(f"expected {WIDTH}x{HEIGHT}, got {source.size}")

    canvas = graded_ground(source).convert("RGBA")
    crop = source.crop(emblem_box(source))
    # A little larger than the first card, still clear of the rounded
    # 1.91:1 crop X and Discord put on the frame.
    emblem_height = 348
    glyph_gap = 20
    edge = 44
    scale = emblem_height / crop.height
    emblem = crop.resize((int(crop.width * scale), emblem_height), Image.Resampling.LANCZOS)

    card_left = edge
    card_right = WIDTH - edge
    inner_width = card_right - card_left - 80
    quote_font = fit_font(QUOTE, SERIF_ITALIC, inner_width, 50)
    quote_mask, _, _ = text_mask(QUOTE, quote_font)
    latin_font = ImageFont.truetype(SANS, 33)
    om_font = ImageFont.truetype(DEVANAGARI, 40)
    latin_mask, latin_left, latin_top = text_mask(ATTR_LATIN, latin_font)
    om_mask, om_left, om_top = text_mask(ATTR_OM, om_font)

    pad_top = 26
    gap = 12
    pad_bottom = 22
    card_height = pad_top + quote_mask.size[1] + gap + max(latin_mask.size[1], om_mask.size[1]) + pad_bottom
    group_height = emblem.height + glyph_gap + card_height
    # Equal space above the glyph and below the card.
    emblem_y = (HEIGHT - group_height) // 2
    if emblem_y < edge:
        raise SystemExit(f"group is too tall for a {edge}px margin: top {emblem_y}")
    emblem_x = (WIDTH - emblem.width) // 2
    canvas.paste(emblem, (emblem_x, emblem_y))

    card_top = emblem_y + emblem.height + glyph_gap
    card_bottom = card_top + card_height
    rounded_card(canvas, (card_left, card_top, card_right, card_bottom), 32, CARD)

    quote_width = quote_mask.size[0]
    paint_gradient_text(canvas, QUOTE, quote_font, ((WIDTH - quote_width) // 2, card_top + pad_top))

    group_width = latin_mask.size[0] + 4 + om_mask.size[0]
    group_x = (WIDTH - group_width) // 2
    line_top = card_top + pad_top + quote_mask.size[1] + gap
    line_height = max(latin_mask.size[1], om_mask.size[1])
    white = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    latin_layer = Image.new("RGBA", latin_mask.size, (*WHITE, 255))
    latin_layer.putalpha(latin_mask)
    om_layer = Image.new("RGBA", om_mask.size, (*WHITE, 255))
    om_layer.putalpha(om_mask)
    white.alpha_composite(
        latin_layer,
        (group_x - latin_left, line_top + (line_height - latin_mask.size[1]) // 2 - latin_top),
    )
    white.alpha_composite(
        om_layer,
        (
            group_x + latin_mask.size[0] + 4 - om_left,
            line_top + (line_height - om_mask.size[1]) // 2 - om_top,
        ),
    )
    canvas.alpha_composite(white)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(OUTPUT, "JPEG", quality=92, optimize=True)
    bottom = HEIGHT - card_bottom
    print(f"wrote {OUTPUT.relative_to(ROOT)} {WIDTH}x{HEIGHT} margins {emblem_y}/{bottom}")


if __name__ == "__main__":
    main()
