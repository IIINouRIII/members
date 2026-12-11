"""Draw docs/og.png: the social card for Members."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = (1200, 630)
BG = "#101120"
PANEL = "#191a2e"
LINE = "#2d2e48"
TEXT = "#ecebfa"
MUTED = "#a5a6c2"
ACCENT = "#8b86ff"

FONTS = Path("C:/Windows/Fonts")
out = Path(__file__).resolve().parent.parent / "docs" / "og.png"


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


img = Image.new("RGB", SIZE, BG)
d = ImageDraw.Draw(img)

d.text((72, 92), "MEMBERS", font=font("consola.ttf", 26), fill=ACCENT)
d.text((72, 146), "A website with", font=font("segoeuib.ttf", 72), fill=TEXT)
d.text((72, 228), "a login.", font=font("segoeuib.ttf", 72), fill=TEXT)
d.text((72, 340), "Email and password. A session. Private notes.", font=font("segoeui.ttf", 28), fill=MUTED)
d.text((72, 382), "Static HTML, rules in the database.", font=font("segoeui.ttf", 28), fill=MUTED)

for i, label in enumerate(["Supabase Auth", "row-level rules", "GitHub Pages"]):
    x = 72 + i * 200
    d.rounded_rectangle((x, 470, x + 186, 514), radius=22, outline=LINE, width=1)
    d.text((x + 16, 482), label, font=font("segoeui.ttf", 17), fill=MUTED)

# Sign-in card
d.rounded_rectangle((720, 130, 1128, 500), radius=22, fill=PANEL, outline=LINE, width=1)
d.text((760, 178), "Sign in", font=font("segoeuib.ttf", 34), fill=TEXT)

for y, label in ((238, "Email"), (320, "Password")):
    d.text((760, y), label, font=font("segoeui.ttf", 17), fill=MUTED)
    d.rounded_rectangle((760, y + 26, 1088, y + 74), radius=10, outline=LINE, width=1)

d.text((778, 276), "you@example.com", font=font("segoeui.ttf", 20), fill="#5f6180")
d.text((778, 358), "••••••••••••", font=font("segoeui.ttf", 22), fill=MUTED)

d.rounded_rectangle((760, 412, 1088, 462), radius=10, fill=ACCENT)
d.text((880, 424), "Sign in", font=font("segoeuib.ttf", 21), fill="#14132b")

img.save(out, optimize=True)
print("wrote", out, out.stat().st_size, "bytes")
