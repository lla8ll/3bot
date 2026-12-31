#!/usr/bin/env python3
"""Rebuild web derivatives; originals are never rewritten."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/brand/originals"
PUBLIC = ROOT / "public"
ICONS = PUBLIC / "icons"
NAVY = "#07112E"
LANCZOS = Image.Resampling.LANCZOS
APPS = ("rafeqi", "3bot-blog", "3bot-notes", "hafizati", "3bot-salary", "myid")
# Approved originals keep their source format; Salary was approved as JPEG.
EXT = {"3bot-salary": "jpg", "myid": "jpg"}

def source(name):
    with Image.open(SOURCE / name) as original:
        return original.convert("RGBA")

def square(image, size):
    assert image.width == image.height, "Expected square icon source"
    return image.resize((size, size), LANCZOS)

def background(image, size, art_size=None):
    canvas = Image.new("RGBA", (size, size), NAVY)
    art = square(image, art_size or size)
    canvas.alpha_composite(art, ((size - art.width)//2, (size-art.height)//2))
    return canvas.convert("RGB")

def png(image, path):
    image.save(path, format="PNG", optimize=True)

def webp(image, path, quality=82):
    image.save(path, format="WEBP", quality=quality, method=6, exact=True)

def fit(image, width, height):
    scale = min(width/image.width, height/image.height)
    return image.resize((round(image.width*scale), round(image.height*scale)), LANCZOS)

def wordmark(image):
    # Crop only effectively transparent outer padding, with a margin for the glow.
    bounds = image.getchannel("A").point(lambda value: 255 if value >= 8 else 0).getbbox()
    if not bounds:
        raise ValueError("Reference logo has no visible artwork")
    x0, y0, x1, y1 = bounds
    return image.crop((max(0,x0-16), max(0,y0-16), min(image.width,x1+16), min(image.height,y1+16)))

ICONS.mkdir(parents=True, exist_ok=True)
parent = source("3bot-ai.png")
webp(square(parent, 384), ICONS / "logo.webp")
png(background(parent, 180), ICONS / "icon-180.png")
for size in (192, 512):
    png(square(parent, size), ICONS / f"icon-{size}.png")
# Whole square artwork is inside the maskable 40%-radius safe circle.
png(background(parent, 512, art_size=280), ICONS / "icon-maskable-512.png")
for size in (16, 32):
    png(square(parent, size), ICONS / f"favicon-{size}.png")
square(parent, 64).save(PUBLIC / "favicon.ico", format="ICO", sizes=[(16,16),(32,32),(48,48),(64,64)])

for app in APPS:
    icon = source(app + "." + EXT.get(app, "png"))
    webp(square(icon, 384).convert("RGB"), ICONS / (app + ".webp"))
    for size in (192, 512):
        png(square(icon, size).convert("RGB"), ICONS / f"{app}-{size}.png")

myid = source("myid.jpg")
for size in (192, 512):
    png(square(myid, size).convert("RGB"), PUBLIC / "MyID" / f"icon-{size}.png")
png(square(myid, 180).convert("RGB"), PUBLIC / "MyID" / "apple-touch-icon.png")
square(myid, 1024).convert("RGB").save(PUBLIC / "MyID" / "icon.jpg", format="JPEG", quality=90, optimize=True)

logo = parent
webp(fit(logo, 384, 384), ICONS / "brand-logo.webp", quality=85)
# Open Graph uses the approved 3bot ecosystem cover, centre-cropped to 1200x630.
with Image.open(PUBLIC / "3bot-ai-cover.jpg") as cover:
    cover = cover.convert("RGB")
    target = 1200 / 630
    height = round(cover.width / target)
    top = (cover.height - height) // 2
    og = cover.crop((0, top, cover.width, top + height)).resize((1200, 630), LANCZOS)
og.save(PUBLIC / "og-image.jpg", format="JPEG", quality=88, optimize=True, progressive=True)
