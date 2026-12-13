"""Экспорт WebP из распакованного приложения Infinite Calculator без запуска окна."""

import argparse
import json
import sys
from pathlib import Path
from unittest.mock import patch

from PIL import Image, ImageColor, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DISPLAY = (480, 150)
SCALE = 3
CELL = 6
# Момент нажатия и пауза до кадра реакции в тактах по 40 мс.
# В этой сборке Midnight и Paris наследуют пустой Scene.burst.
# У них выбираем момент обычной анимации с метеором и подсветкой башни.
TIMING = {
    "midnight": (120, 13),
    "paris": (139, 17),
    "sakura": (50, 15),
    "hacker": (50, 8),
    "ocean": (50, 8),
}


def save(image, filename):
    path = ROOT / filename
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", lossless=True, method=6)
    print(f"{filename}  {image.width}×{image.height}  {path.stat().st_size} Б")


def luminance(rgb):
    def linear(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = map(linear, rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(text, background):
    light, dark = sorted([text, luminance(background)], reverse=True)
    return (light + 0.05) / (dark + 0.05)


def caption_pair(images, app, theme, line="2 + 3", number="5"):
    """Крупная запись для узких экранов. Проверяем всю подложку текста в обоих кадрах."""
    w, h = images[0].size
    fonts = app / "assets/fonts"
    labels = [
        ((w - 22 * SCALE, 34 * SCALE), line,
         ImageFont.truetype(str(fonts / "DejaVuSans.ttf"), 23 * SCALE)),
        ((w - 22 * SCALE, 96 * SCALE), number,
         ImageFont.truetype(str(fonts / "DejaVuSans-Bold.ttf"), 56 * SCALE))
    ]
    boxes = []
    for (x, y), value, font in labels:
        left, top, right, bottom = font.getbbox(value, anchor="rm")
        box = (x + left - 4, y + top - 4, x + right + 4, y + bottom + 4)
        if not (0 < box[0] < box[2] < w and 0 < box[1] < box[3] < h):
            raise ValueError(f"{theme['name']} — текст за пределами холста")
        boxes.append(box)

    text_lum = luminance(ImageColor.getrgb(theme["text"]))
    base = Image.new("RGB", (w, h), theme["display_bg"])
    start = min(box[0] for box in boxes)
    # Подложка появляется только там, где детали сцены мешают чтению.
    for opacity in range(0, 256, 15):
        mask = Image.new("L", (w, 1))
        mask.putdata([round(opacity * min(1, max(0, 1 + (x - start) / (w * 0.09))))
                      for x in range(w)])
        mask = mask.resize((w, h))
        pair = [Image.composite(base, image, mask) for image in images]
        colors = {color for image in pair for box in boxes
                  for _, color in image.crop(box).getcolors(w * h)}
        minimum = min(contrast(text_lum, color) for color in colors)
        if minimum >= 7:
            break
    else:
        raise ValueError(f"{theme['name']} — слишком низкий контраст")
    print(f"{theme['name']} — минимальный контраст {minimum:.2f}:1")
    for image in pair:
        draw = ImageDraw.Draw(image)
        for at, value, font in labels:
            draw.text(at, value, font=font, fill=theme["text"], anchor="rm")
    return pair


def display(item, app):
    from tools.preview_scenes import THEMES, SCENES
    from scene_raster import RasterView

    theme = THEMES[item["id"]]
    moment, delay = TIMING[item["id"]]
    now = 1000.0
    # Как в tools/preview_scenes.frames, но фиксируем время уже до build().
    with patch("time.monotonic", lambda: now):
        view = RasterView(*DISPLAY, seed=3)
        scene = SCENES[theme["scene"]](view)
        scene.build(theme)
        frames = []
        for ticks in (moment, delay):
            if frames:
                scene.burst(theme, strong=True)
            for _ in range(ticks):
                now += 0.04
                scene.tick(theme, now, 0.04)
            frames.append(view.cv.render(*DISPLAY, theme["display_bg"], scale=SCALE))
    if view.cv.bad or frames[0].tobytes() == frames[1].tobytes():
        raise ValueError(f"{item['id']} — ошибки палитры или одинаковые кадры")
    save(frames[0].resize((256, 80), Image.Resampling.LANCZOS), item["thumb"])
    rest, active = caption_pair(frames, app, theme)
    save(rest, item["src"])
    save(active, item["reaction"])


def studio(item):
    from calc.pixelgen import generate
    from tools.preview_scenes import THEMES, SCENES
    from scene_raster import RasterView

    palette = THEMES[item["palette"]]
    art, found = generate(item["name"], w=96, h=54, seed=item["seed"], style=palette)
    print(item["name"], "→", ", ".join(found))
    if set(found) != set(item["concepts"]):
        raise ValueError(f"{item['id']} — изменился набор распознанных понятий")
    # В приложении дождь и звёзды — отдельные эффекты поверх клеток.
    # Снимаем первый кадр PixelScene в целочисленном масштабе без сглаживания.
    size = (art["w"] * CELL, art["h"] * CELL)
    with patch("time.monotonic", return_value=1000.0):
        view = RasterView(*size)
        scene = SCENES["pixel"](view)
        scene.build(dict(palette, art=art))
        image = view.cv.render(*size, palette["display_bg"], scale=1)
    save(image, item["src"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app", type=Path, help="путь к каталогу infinite_calculator, где лежит main.py")
    app = parser.parse_args().app.resolve()
    if not (app / "tools/preview_scenes.py").is_file() or not (app / "tests/scene_raster.py").is_file():
        parser.error("Нужны tools/preview_scenes.py и tests/scene_raster.py из полного архива")
    sys.dont_write_bytecode = True
    sys.path[:2] = [str(app), str(app / "tests")]
    data = json.loads((ROOT / "src/data/themes.json").read_text(encoding="utf-8"))
    for item in data["themes"]:
        display(item, app)
    for item in data["studio"]:
        studio(item)
