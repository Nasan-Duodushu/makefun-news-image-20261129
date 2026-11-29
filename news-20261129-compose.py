#!/usr/bin/env python3
"""Compose the 29 November 2026 front page: four generated panel
illustrations in a 2x2 grid under a navy masthead, with crisp PIL-drawn
captions so every word on the page is spelled exactly right.

Panels (generated in-session, no text in them):
  1 Madrid    — voters queuing at a polling station, Spanish flags
  2 Kyiv      — night skyline, searchlights and air-defence streaks
  3 Cloud One — dark data-centre corridor, red warning glow
  4 Los Angeles — Manhattan Beach pier, people looking skyward
Captions are the four stories verified across 2+ independent sources
(Reuters/Clash Report/Smart Pro News for Spain; World Security Desk /
World Conflict Monitor / Ukraine Monitor for Kyiv; Reuters via Military
Times / SiliconANGLE / Defense News for Cloud One; USGS / KTLA / NBC LA
for the quake). Captions are kept to <=88 chars so they fit two lines
at width 44.
"""
import os
import textwrap
from PIL import Image, ImageDraw, ImageFont

PANELS_DIR = "/home/hatch/workspace/makefun/repos/news-image-20261129"
OUT = "/home/hatch/workspace/makefun/repos/news-image-20261129/asset.jpg"

NAVY = (20, 38, 74)
CREAM = (243, 237, 218)
INK = (20, 38, 74)
RULE = (20, 38, 74)

SERIF_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

PANELS = [
    ("media-generation-panel1-spain-votes-0-d32c088d-45d1-4257-9ba8-15cb7303631b.webp",
     "MADRID", "Spain votes in a snap election, the right ahead and Vox set to enter government."),
    ("media-generation-panel2-kyiv-braces-0-7597ec8c-45ff-4baf-b508-ce125fa5c867.webp",
     "KYIV, UKRAINE", "Zelenskyy warns of a new mass strike as Russia fires missiles and drones at Kyiv."),
    ("media-generation-panel3-cloud-breach-0-83181f27-cfdd-4fa0-8dbb-77d8b84252c5.webp",
     "WASHINGTON", "Hackers breached the Air Force's flagship cloud; personnel and logistics data at risk."),
    ("media-generation-panel4-la-quake-0-985cf398-8520-448d-9299-3e7a1d01ed78.webp",
     "LOS ANGELES", "A 5.0 quake off Manhattan Beach rattles Los Angeles, with dozens of aftershocks."),
]

W = H = 1024
MARGIN = 24
COL_W = (W - 2 * MARGIN - 24) // 2          # 476
IMG_H = 290
CAP_H = 92

page = Image.new("RGB", (W, H), CREAM)
draw = ImageDraw.Draw(page)

# Masthead: navy band with the paper name and the date it sums up.
draw.rectangle([0, MARGIN, W, MARGIN + 108], fill=NAVY)
mast = ImageFont.truetype(SERIF_BOLD, 58)
draw.text((W // 2, MARGIN + 46), "THE WORLD", font=mast, fill=CREAM, anchor="mm")
date_font = ImageFont.truetype(SANS, 23)
draw.text((W // 2, MARGIN + 88), "S U N D A Y   2 9   N O V E M B E R   2 0 2 6",
          font=date_font, fill=CREAM, anchor="mm")
draw.line([MARGIN, MARGIN + 122, W - MARGIN, MARGIN + 122], fill=RULE, width=2)

# Two rows of panels with captions.
kick_font = ImageFont.truetype(SANS_BOLD, 20)
cap_font = ImageFont.truetype(SANS, 21)
top = MARGIN + 140
for i, (fname, kicker, caption) in enumerate(PANELS):
    x = MARGIN + (i % 2) * (COL_W + 24)
    y = top + (i // 2) * (IMG_H + CAP_H + 14)
    img = Image.open(f"{PANELS_DIR}/{fname}").convert("RGB")
    img = img.resize((COL_W, IMG_H), Image.LANCZOS)
    page.paste(img, (x, y))
    draw.rectangle([x, y, x + COL_W, y + IMG_H], outline=NAVY, width=2)
    # Caption: bold kicker on its own lead, then the headline wrapped.
    draw.text((x, y + IMG_H + 10), kicker, font=kick_font, fill=INK)
    lines = textwrap.wrap(caption, width=44)
    assert len(lines) <= 2, f"caption overflows 2 lines: {caption!r} -> {lines}"
    for j, line in enumerate(lines[:2]):
        draw.text((x, y + IMG_H + 36 + j * 26), line, font=cap_font, fill=INK)

# Footer.
foot_font = ImageFont.truetype(SANS, 16)
draw.line([MARGIN, H - 52, W - MARGIN, H - 52], fill=RULE, width=1)
draw.text((W // 2, H - 34), "Four stories from Sunday 29 November 2026",
          font=foot_font, fill=INK, anchor="mm")

page.save(OUT, "JPEG", quality=85, optimize=True)
print("wrote", OUT, os.path.getsize(OUT), "bytes,", Image.open(OUT).size)
