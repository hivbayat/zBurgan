# -*- coding: utf-8 -*-
"""Extract transparent logo assets from the black-background source lockup."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(r"C:\proeckt\zBurGan")
SRC = ROOT / "photo_5244628881078165778_y.jpg"
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)

# Measured on the 1280x427 source (pure black background)
BADGE = (57, 24, 363, 380)      # left, top, right, bottom
WORD = (395, 115, 1242, 248)    # "zBurGan" wordmark only (tagline excluded)
LOCKUP = (57, 24, 1242, 248)    # badge + wordmark


def unpremultiply(img: Image.Image, floor: float = 10.0) -> Image.Image:
    """The source was composited on pure black, so the pixel value is the
    premultiplied colour. Recover straight alpha and colour."""
    a = np.asarray(img.convert("RGB")).astype(np.float32)
    m = a.max(axis=2)
    alpha = np.clip((m - floor) / (255.0 - floor), 0.0, 1.0)
    rgb = np.where(m[..., None] > 1e-3, a / np.maximum(m, 1e-3)[..., None] * 255.0, 0.0)
    rgb = np.clip(rgb, 0.0, 255.0)
    rgba = np.dstack([rgb, alpha * 255.0]).round().astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def trim(img: Image.Image, pad: int = 2) -> Image.Image:
    bbox = img.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
    if not bbox:
        return img
    l, t, r, b = bbox
    l, t = max(0, l - pad), max(0, t - pad)
    r, b = min(img.width, r + pad), min(img.height, b + pad)
    return img.crop((l, t, r, b))


src = Image.open(SRC).convert("RGB")

for name, box in (("logo-lockup", LOCKUP), ("logo-mark", BADGE), ("logo-word", WORD)):
    art = trim(unpremultiply(src.crop(box)))
    art.save(OUT / f"{name}.png")
    print(f"{name}: {art.size}")

# ---- app icon (badge centred on the brand's base colour) -------------------
mark = Image.open(OUT / "logo-mark.png")
for size in (64, 180, 512):
    tile = Image.new("RGB", (size, size), "#06070E")
    d = ImageDraw.Draw(tile)
    inner = int(size * 0.86)
    mh = inner
    mw = round(mark.width * (mh / mark.height))
    scaled = mark.resize((mw, mh), Image.LANCZOS)
    tile.paste(scaled, ((size - mw) // 2, (size - mh) // 2), scaled)
    if size == 180:  # touch icons must be opaque, keep the rounded field subtle
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.2), outline="#141830", width=2)
    tile.save(OUT / f"icon-{size}.png")
    print(f"icon-{size}: {tile.size}")


# ---- header lockup --------------------------------------------------------
# The source lockup puts the badge at 2.7x the wordmark height, which leaves the
# name unreadable at header size. The header variant keeps both parts whole and
# brings the wordmark closer to the badge, so nothing is clipped and the name
# still reads at 30px.


def compose_lockup(badge_h: int, word_h: int, gap: int, out_name: str) -> Image.Image:
    badge = Image.open(OUT / "logo-mark.png")
    word = Image.open(OUT / "logo-word.png")

    b = badge.resize((round(badge.width * badge_h / badge.height), badge_h), Image.LANCZOS)
    w = word.resize((round(word.width * word_h / word.height), word_h), Image.LANCZOS)

    canvas = Image.new("RGBA", (b.width + gap + w.width, badge_h), (0, 0, 0, 0))
    canvas.alpha_composite(b, (0, 0))
    # optical centre, lifted slightly the way the original lockup does it
    top = round(badge_h * 0.5 - badge_h * 0.056) - w.height // 2
    canvas.alpha_composite(w, (b.width + gap, top))
    canvas.save(OUT / out_name)
    print(f"{out_name}: {canvas.size}")
    return canvas


lockup = compose_lockup(badge_h=120, word_h=80, gap=32, out_name="logo-lockup.png")

# ---- social preview card --------------------------------------------------
og = Image.new("RGB", (1200, 630), "#06070E")
scale = min(900 / lockup.width, 380 / lockup.height)
art = lockup.resize((round(lockup.width * scale), round(lockup.height * scale)), Image.LANCZOS)
og.paste(art, ((1200 - art.width) // 2, (630 - art.height) // 2), art)
og.save(OUT / "og.png")
print(f"og: {og.size}, lockup on it: {art.size}")

