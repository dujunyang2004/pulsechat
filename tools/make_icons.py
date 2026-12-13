"""Generate launcher icons for PulseChat (indigo tile + white chat bubble)."""

from pathlib import Path

from PIL import Image, ImageDraw

RES = Path(
    r"C:\Users\Administrator\Documents\deepseek-harness\default-workspace\build\mobile\android\app\src\main\res"
)
SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

TOP = (94, 124, 255)
BOTTOM = (58, 84, 235)
ACCENT = (76, 111, 255)


def gradient(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(size - 1, 1)
        color = tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
        draw.line([(0, y), (size, y)], fill=color)
    return img


def render(size: int, rounded: bool) -> Image.Image:
    scale = 4
    n = size * scale
    base = gradient(n)

    mask = Image.new("L", (n, n), 0)
    mask_draw = ImageDraw.Draw(mask)
    if rounded:
        mask_draw.ellipse([0, 0, n - 1, n - 1], fill=255)
    else:
        mask_draw.rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * 0.22), fill=255)

    icon = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    icon.paste(base, (0, 0), mask)
    draw = ImageDraw.Draw(icon)

    # Chat bubble with a tail, kept inside the safe area of adaptive masks.
    left, right = 0.23 * n, 0.77 * n
    top, bottom = 0.28 * n, 0.63 * n
    draw.rounded_rectangle(
        [left, top, right, bottom], radius=0.11 * n, fill=(255, 255, 255, 255)
    )
    draw.polygon(
        [
            (0.31 * n, bottom - 0.01 * n),
            (0.31 * n, bottom + 0.10 * n),
            (0.43 * n, bottom - 0.01 * n),
        ],
        fill=(255, 255, 255, 255),
    )

    dot_r = 0.033 * n
    dot_y = 0.455 * n
    for cx in (0.38 * n, 0.50 * n, 0.62 * n):
        draw.ellipse(
            [cx - dot_r, dot_y - dot_r, cx + dot_r, dot_y + dot_r],
            fill=(*ACCENT, 255),
        )

    return icon.resize((size, size), Image.LANCZOS)


def main() -> None:
    for folder, size in SIZES.items():
        target = RES / folder
        target.mkdir(parents=True, exist_ok=True)
        render(size, rounded=False).save(target / "ic_launcher.png")
        render(size, rounded=True).save(target / "ic_launcher_round.png")
        print(f"{folder}: {size}px")


if __name__ == "__main__":
    main()
