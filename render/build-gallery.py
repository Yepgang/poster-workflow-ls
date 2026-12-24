"""Build a contact sheet of the example posters (optional utility)."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "gallery.png"

ITEMS = [
    ("out/2026-12-27_reading-club_v1/reading-club-xiaohongshu.png", "活动 · 自动艺术字"),
    ("out/2026-12-27_reading-club-photo_v1/reading-club-photo-moments.png", "活动 · 带图"),
    ("out/2026-12-31_volunteer-recruit_v1/volunteer-recruit-xiaohongshu.png", "招募 · 要点"),
    ("out/2026-12-24_weekly-note_v1/weekly-note-moments.png", "金句 · 观点"),
]

W, H = 1600, 1680
MARGIN = 70
GAP = 40
HEADER = 150
BG = "#F4E9DA"
INK = "#241A12"
MUTED = "#776759"
LINE = "#D9CBB8"

FONT_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
FONT_REG = "C:/Windows/Fonts/msyh.ttc"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def contain(image: Image.Image, max_w: int, max_h: int) -> Image.Image:
    scale = min(max_w / image.width, max_h / image.height)
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    return image.resize(size, Image.Resampling.LANCZOS)


def main() -> None:
    canvas = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(canvas)

    title_font = font(FONT_BOLD, 50)
    sub_font = font(FONT_REG, 23)
    label_font = font(FONT_BOLD, 22)

    draw.text((MARGIN, 46), "海报工作流 · 示例", font=title_font, fill=INK)
    draw.text((MARGIN, 112), "3 个模板 / 3 套风格 / 3 个尺寸  ·  内容配置驱动，出图自动校验", font=sub_font, fill=MUTED)
    draw.line((MARGIN, HEADER - 18, W - MARGIN, HEADER - 18), fill=LINE, width=2)

    cell_w = (W - MARGIN * 2 - GAP) // 2
    cell_h = (H - HEADER - MARGIN - GAP) // 2
    thumb_h = cell_h - 70

    for index, (rel_path, label) in enumerate(ITEMS):
        source = ROOT / rel_path
        image = Image.open(source).convert("RGB")
        thumb = contain(image, cell_w - 40, thumb_h)

        col = index % 2
        row = index // 2
        cell_x = MARGIN + col * (cell_w + GAP)
        cell_y = HEADER + row * (cell_h + GAP)

        x = cell_x + (cell_w - thumb.width) // 2
        y = cell_y

        # Soft shadow + thin edge so the cream posters separate from the sheet.
        shadow = Image.new("RGBA", (thumb.width + 24, thumb.height + 24), (0, 0, 0, 0))
        shadow_draw = ImageDraw.Draw(shadow)
        shadow_draw.rectangle((12, 12, thumb.width + 12, thumb.height + 12), fill=(36, 26, 18, 60))
        shadow = shadow.filter(ImageFilter.GaussianBlur(12))
        canvas.paste(shadow, (x - 12, y - 10), shadow)
        canvas.paste(thumb, (x, y))
        draw.rectangle((x - 1, y - 1, x + thumb.width, y + thumb.height), outline=LINE, width=2)

        draw.text((cell_x + 20, y + thumb.height + 18), label, font=label_font, fill=INK)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT, quality=95)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
