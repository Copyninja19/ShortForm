"""Generate the social preview image. Requires Pillow."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size, bold=False):
    candidates = [
        Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold
             else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ]
    for path in candidates:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default(size=size)


card = Image.new("RGB", (1200, 630), "#fafaf9")
draw = ImageDraw.Draw(card)
draw.rounded_rectangle((24, 24, 1176, 606), radius=32, outline="#e7e5e4", width=2)
draw.rounded_rectangle((72, 70, 144, 142), radius=20, fill="#203a32")
mark = Image.new("RGBA", (72, 72))
mark_draw = ImageDraw.Draw(mark)
mark_draw.rounded_rectangle((25, 19, 32, 52), radius=3, fill="#d7ef78")
mark_draw.rounded_rectangle((40, 25, 47, 52), radius=3, fill="#d7ef78")
mark = mark.rotate(-34, resample=Image.Resampling.BICUBIC)
card.paste(mark, (72, 70), mark)
draw.text((162, 79), "shortform.", font=font(40, True), fill="#111111")
draw.text((72, 234), "Free URL Shortener", font=font(68, True), fill="#111111")
draw.text((74, 329), "Custom links and click analytics", font=font(34), fill="#3f3f3f")
draw.rounded_rectangle((74, 483, 236, 493), radius=5, fill="#b8321f")
card.save(Path(__file__).resolve().parents[1] / "public" / "social-card.png", optimize=True)
