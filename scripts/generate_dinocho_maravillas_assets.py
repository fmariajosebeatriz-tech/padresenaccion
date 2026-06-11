from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(r"D:\Proyectos\Padresenaccion")
MARAVILLAS = ROOT / "Videos" / "Dinocho_Maravillas_del_Mundo"
VIAJA = ROOT / "Videos" / "Dinocho_Viaja_por_el_Mundo"
DINO = ROOT / "Canal" / "01_branding" / "personajes" / "dinocho" / "recortes" / "dinocho_canonico_fullbody_transparente_recortado.png"

SIZE = (1280, 720)
SCENES = MARAVILLAS / "03_assets" / "finales"
BACKGROUNDS = MARAVILLAS / "03_assets" / "fondos"


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in [
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\calibrib.ttf",
    ]:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def fit_crop(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    img = img.convert("RGB")
    sw, sh = size
    scale = max(sw / img.width, sh / img.height)
    resized = img.resize((math.ceil(img.width * scale), math.ceil(img.height * scale)), Image.Resampling.LANCZOS)
    left = (resized.width - sw) // 2
    top = (resized.height - sh) // 2
    return resized.crop((left, top, left + sw, top + sh))


def gradient(top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    img = Image.new("RGB", SIZE)
    draw = ImageDraw.Draw(img)
    for y in range(SIZE[1]):
        t = y / (SIZE[1] - 1)
        color = tuple(round(top[i] * (1 - t) + bottom[i] * t) for i in range(3))
        draw.line([(0, y), (SIZE[0], y)], fill=color)
    return img


def rounded_img(img: Image.Image, size: tuple[int, int], radius: int = 34) -> Image.Image:
    crop = fit_crop(img, size).convert("RGBA")
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size[0], size[1]), radius=radius, fill=255)
    crop.putalpha(mask)
    return crop


def circle_img(img: Image.Image, diameter: int) -> Image.Image:
    crop = fit_crop(img, (diameter, diameter)).convert("RGBA")
    mask = Image.new("L", (diameter, diameter), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, diameter - 1, diameter - 1), fill=255)
    crop.putalpha(mask)
    return crop


def paste_shadow(base: Image.Image, overlay: Image.Image, xy: tuple[int, int], blur: int = 16, offset: tuple[int, int] = (10, 16)) -> None:
    overlay = overlay.convert("RGBA")
    shadow = Image.new("RGBA", overlay.size, (0, 0, 0, 0))
    alpha = overlay.getchannel("A")
    shadow.putalpha(alpha.point(lambda p: int(p * 0.34)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(shadow, (xy[0] + offset[0], xy[1] + offset[1]))
    base.alpha_composite(overlay, xy)


def resized_dino(height: int) -> Image.Image:
    dino = Image.open(DINO).convert("RGBA")
    width = round(dino.width * height / dino.height)
    return dino.resize((width, height), Image.Resampling.LANCZOS)


def draw_sparkles(draw: ImageDraw.ImageDraw, seed: int, count: int = 70) -> None:
    rng = random.Random(seed)
    for _ in range(count):
        x = rng.randint(40, SIZE[0] - 40)
        y = rng.randint(30, SIZE[1] - 30)
        r = rng.choice([2, 2, 3, 4])
        fill = rng.choice([(255, 245, 164), (255, 218, 93), (255, 255, 255), (147, 226, 255)])
        draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def draw_magic_map(base: Image.Image, box: tuple[int, int, int, int]) -> None:
    draw = ImageDraw.Draw(base)
    x0, y0, x1, y1 = box
    draw.rounded_rectangle((x0 + 14, y0 + 18, x1 + 14, y1 + 18), radius=38, fill=(72, 70, 108, 70))
    draw.rounded_rectangle(box, radius=38, fill=(255, 231, 165), outline=(255, 250, 215), width=5)
    for i in range(7):
        x = x0 + 55 + i * 94
        draw.arc((x, y0 + 35, x + 250, y1 - 35), start=190, end=340, fill=(106, 182, 160), width=3)
    route = [(x0 + 85, y1 - 100), (x0 + 220, y0 + 115), (x0 + 375, y0 + 260), (x0 + 540, y0 + 110), (x1 - 85, y1 - 95)]
    for a, b in zip(route, route[1:]):
        draw.line((a, b), fill=(232, 83, 94), width=6)
    for x, y in route:
        draw.ellipse((x - 15, y - 15, x + 15, y + 15), fill=(255, 255, 255), outline=(232, 83, 94), width=4)
    for x, y in [(x0 + 150, y0 + 310), (x0 + 315, y0 + 145), (x0 + 500, y0 + 330), (x1 - 155, y0 + 210)]:
        draw.polygon([(x, y - 38), (x + 52, y + 42), (x - 52, y + 42)], fill=(90, 175, 130), outline=(50, 124, 103))
        draw.polygon([(x, y - 38), (x + 15, y - 14), (x - 16, y - 14)], fill=(255, 255, 255))
    draw.ellipse((x1 - 225, y0 + 54, x1 - 123, y0 + 156), fill=(255, 202, 75), outline=(255, 248, 203), width=5)


def draw_title(draw: ImageDraw.ImageDraw, text: str, xy: tuple[int, int], max_width: int, start_size: int, fill=(255, 255, 255)) -> None:
    size = start_size
    chosen = font(size)
    while size > 28:
        bbox = draw.textbbox((0, 0), text, font=chosen, stroke_width=5)
        if bbox[2] - bbox[0] <= max_width:
            break
        size -= 4
        chosen = font(size)
    draw.text(xy, text, font=chosen, fill=fill, stroke_fill=(36, 52, 82), stroke_width=7)


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(path, quality=95, optimize=True)


def opening(out: Path, seed: int = 1) -> None:
    base = gradient((92, 205, 239), (146, 221, 150)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 510, 1280, 720), fill=(90, 190, 125, 255))
    draw_magic_map(base, (80, 90, 815, 595))
    for name, xy in [
        ("iguazu_falls_dinocho.png", (130, 110)),
        ("aurora_boreal_dinocho.png", (345, 96)),
        ("machu_picchu_dinocho.png", (575, 128)),
        ("great_barrier_reef_dinocho.png", (300, 385)),
    ]:
        portal = circle_img(Image.open(SCENES / name), 112)
        base.alpha_composite(portal, xy)
        ImageDraw.Draw(base).ellipse((xy[0], xy[1], xy[0] + 112, xy[1] + 112), outline=(255, 255, 255), width=5)
    draw_sparkles(draw, seed, 80)
    dino = resized_dino(575)
    paste_shadow(base, dino, (815, 120), blur=18)
    save(base, out)


def transition(out: Path) -> None:
    base = gradient((103, 210, 241), (255, 221, 145)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw_magic_map(base, (160, 80, 1120, 640))
    icons = [
        ("iguazu_falls_dinocho.png", (210, 160)),
        ("grand_canyon_dinocho.png", (430, 405)),
        ("great_wall_dinocho.png", (690, 150)),
        ("great_barrier_reef_dinocho.png", (910, 410)),
    ]
    for name, xy in icons:
        portal = circle_img(Image.open(SCENES / name), 126)
        base.alpha_composite(portal, xy)
        draw.ellipse((xy[0], xy[1], xy[0] + 126, xy[1] + 126), outline=(255, 255, 255), width=6)
    for x, y in [(365, 300), (510, 335), (645, 305), (780, 340), (900, 330)]:
        draw.ellipse((x - 10, y - 7, x + 10, y + 7), fill=(255, 80, 100, 230))
    draw_sparkles(draw, 8, 60)
    save(base, out)


def closing(out: Path) -> None:
    base = gradient((255, 198, 118), (110, 178, 225)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 510, 1280, 720), fill=(95, 184, 124, 255))
    draw_magic_map(base, (445, 170, 1130, 585))
    draw_sparkles(draw, 11, 90)
    dino = resized_dino(585)
    paste_shadow(base, dino, (120, 105), blur=18)
    save(base, out)


def care(out: Path) -> None:
    base = gradient((138, 219, 248), (165, 230, 160)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 485, 1280, 720), fill=(80, 184, 104, 255))
    draw.ellipse((860, 120, 960, 220), fill=(255, 214, 76, 230))
    for x in [190, 340, 1040, 1160]:
        draw.rectangle((x - 18, 390, x + 18, 550), fill=(115, 95, 62))
        draw.ellipse((x - 88, 285, x + 88, 440), fill=(57, 155, 92))
    draw.rounded_rectangle((745, 560, 840, 620), radius=12, fill=(255, 255, 255), outline=(170, 170, 170), width=3)
    for x, y, c in [(630, 540, (255, 93, 126)), (675, 555, (255, 221, 82)), (705, 535, (145, 101, 255))]:
        draw.line((x, y + 60, x, y + 10), fill=(47, 128, 72), width=5)
        draw.ellipse((x - 18, y - 8, x + 18, y + 28), fill=c)
    dino = resized_dino(520)
    paste_shadow(base, dino, (135, 175), blur=18)
    draw_sparkles(draw, 14, 45)
    save(base, out)


def recap(out: Path) -> None:
    base = gradient((93, 207, 240), (250, 227, 156)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    panels = [
        ("iguazu_falls_dinocho.png", (70, 80), (335, 255)),
        ("grand_canyon_dinocho.png", (70, 385), (335, 560)),
        ("aurora_boreal_dinocho.png", (875, 80), (1140, 255)),
        ("great_barrier_reef_dinocho.png", (875, 385), (1140, 560)),
    ]
    for name, xy, _ in panels:
        img = rounded_img(Image.open(SCENES / name), (285, 200), 34)
        base.alpha_composite(img, xy)
        draw.rounded_rectangle((xy[0], xy[1], xy[0] + 285, xy[1] + 200), radius=34, outline=(255, 255, 255), width=6)
    draw.rounded_rectangle((455, 150, 825, 570), radius=60, fill=(255, 246, 196, 210), outline=(255, 255, 255), width=6)
    dino = resized_dino(470)
    paste_shadow(base, dino, (488, 150), blur=16)
    for x, y, c in [(635, 575, (255, 92, 120)), (680, 585, (255, 220, 80)), (720, 575, (126, 202, 103))]:
        draw.line((x, y + 60, x, y + 10), fill=(45, 132, 73), width=5)
        draw.ellipse((x - 18, y - 8, x + 18, y + 28), fill=c)
    draw_sparkles(draw, 16, 75)
    save(base, out)


def draw_clouds(draw: ImageDraw.ImageDraw, y: int, seed: int, count: int = 5) -> None:
    rng = random.Random(seed)
    for _ in range(count):
        x = rng.randint(-40, SIZE[0] - 160)
        w = rng.randint(110, 190)
        h = rng.randint(38, 64)
        color = (255, 255, 255, rng.randint(150, 215))
        draw.ellipse((x, y, x + w, y + h), fill=color)
        draw.ellipse((x + 34, y - 20, x + w - 26, y + h - 8), fill=color)
        y += rng.randint(8, 22)


def draw_suitcase(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], color: tuple[int, int, int]) -> None:
    x0, y0, x1, y1 = box
    draw.rounded_rectangle((x0, y0, x1, y1), radius=24, fill=color, outline=(65, 82, 108), width=5)
    draw.rounded_rectangle((x0 + 42, y0 - 36, x1 - 42, y0 + 8), radius=16, outline=(65, 82, 108), width=8)
    draw.line((x0 + 42, y0 + 12, x0 + 42, y1 - 12), fill=(255, 245, 190), width=6)
    draw.line((x1 - 42, y0 + 12, x1 - 42, y1 - 12), fill=(255, 245, 190), width=6)
    draw.rectangle((x0 + 78, y0 + 42, x1 - 78, y0 + 56), fill=(255, 245, 190))
    for x in (x0 + 42, x1 - 42):
        draw.ellipse((x - 18, y1 - 6, x + 18, y1 + 30), fill=(53, 66, 89))


def dino_packing(out: Path) -> None:
    base = gradient((125, 219, 246), (255, 218, 154)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 465, 1280, 720), fill=(236, 184, 126, 255))
    draw.rectangle((0, 443, 1280, 470), fill=(255, 239, 189, 255))
    draw.rounded_rectangle((70, 80, 410, 310), radius=28, fill=(190, 234, 255, 240), outline=(255, 255, 255), width=8)
    draw_clouds(draw, 138, seed=21, count=3)
    draw.rectangle((88, 295, 392, 310), fill=(109, 181, 108, 210))
    draw.rounded_rectangle((865, 110, 1138, 410), radius=26, fill=(255, 248, 204, 255), outline=(255, 255, 255), width=8)
    draw_magic_map(base, (906, 160, 1100, 370))
    draw_suitcase(draw, (550, 455, 870, 665), (255, 109, 118))
    for x, y, c in [(615, 410, (103, 211, 255)), (690, 392, (255, 222, 80)), (765, 416, (137, 214, 116))]:
        draw.rounded_rectangle((x, y, x + 95, y + 62), radius=16, fill=c, outline=(255, 255, 255), width=4)
    draw_sparkles(draw, 22, 45)
    dino = resized_dino(530)
    paste_shadow(base, dino, (125, 150), blur=18)
    save(base, out)


def dino_leaving_home(out: Path) -> None:
    base = gradient((109, 211, 243), (153, 229, 159)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 500, 1280, 720), fill=(90, 184, 110, 255))
    draw_clouds(draw, 80, seed=31, count=5)
    draw.polygon([(780, 235), (1060, 235), (1120, 500), (720, 500)], fill=(255, 239, 185), outline=(221, 169, 102))
    draw.polygon([(735, 240), (1085, 240), (910, 120)], fill=(233, 101, 97), outline=(166, 80, 76))
    draw.rounded_rectangle((855, 330, 950, 500), radius=12, fill=(113, 82, 62), outline=(83, 60, 50), width=5)
    draw.rounded_rectangle((1000, 315, 1080, 390), radius=12, fill=(126, 217, 242), outline=(255, 255, 255), width=5)
    draw_suitcase(draw, (455, 500, 650, 640), (97, 183, 236))
    draw.line((505, 493, 505, 430), fill=(65, 82, 108), width=9)
    draw.rounded_rectangle((465, 420, 545, 450), radius=12, fill=(65, 82, 108))
    for x in [160, 275, 1160]:
        draw.rectangle((x - 15, 370, x + 15, 535), fill=(104, 85, 58))
        draw.ellipse((x - 78, 260, x + 78, 410), fill=(59, 163, 94))
    dino = resized_dino(535)
    paste_shadow(base, dino, (110, 160), blur=18)
    draw_sparkles(draw, 32, 50)
    save(base, out)


def dino_bus_window(out: Path) -> None:
    base = gradient((255, 220, 130), (255, 151, 103)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rectangle((0, 0, 1280, 720), fill=(255, 211, 113, 255))
    draw.rounded_rectangle((60, 55, 1220, 650), radius=68, fill=(255, 195, 70), outline=(255, 245, 181), width=10)
    draw.rounded_rectangle((130, 120, 790, 515), radius=36, fill=(131, 218, 249), outline=(255, 255, 255), width=10)
    for y, c in [(360, (118, 201, 121)), (430, (91, 175, 102)), (500, (73, 144, 93))]:
        draw.rectangle((140, y, 780, y + 90), fill=c)
    draw.ellipse((635, 150, 715, 230), fill=(255, 221, 84, 230))
    draw_clouds(draw, 185, seed=41, count=4)
    for x in [220, 385, 555, 710]:
        draw.polygon([(x, 385), (x + 75, 515), (x - 75, 515)], fill=(84, 156, 104), outline=(58, 128, 91))
    draw.rounded_rectangle((75, 545, 1205, 680), radius=34, fill=(255, 167, 74), outline=(224, 125, 64), width=7)
    draw.ellipse((235, 620, 335, 720), fill=(49, 58, 76))
    draw.ellipse((900, 620, 1000, 720), fill=(49, 58, 76))
    draw.rounded_rectangle((865, 135, 1135, 492), radius=36, fill=(255, 236, 178), outline=(255, 255, 255), width=7)
    draw.rounded_rectangle((920, 405, 1130, 570), radius=24, fill=(92, 178, 227), outline=(64, 126, 171), width=5)
    dino = resized_dino(520)
    paste_shadow(base, dino, (785, 140), blur=18)
    draw_sparkles(draw, 42, 38)
    save(base, out)


def dino_bus_map(out: Path) -> None:
    base = gradient((121, 218, 247), (255, 211, 142)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.rounded_rectangle((70, 70, 1210, 650), radius=58, fill=(255, 202, 84), outline=(255, 247, 185), width=10)
    draw.rounded_rectangle((110, 120, 555, 465), radius=34, fill=(132, 219, 249), outline=(255, 255, 255), width=9)
    draw.rectangle((120, 365, 545, 465), fill=(92, 183, 105))
    draw_clouds(draw, 175, seed=51, count=3)
    draw_magic_map(base, (610, 145, 1135, 575))
    draw.rounded_rectangle((130, 495, 1110, 660), radius=38, fill=(255, 160, 74), outline=(224, 120, 62), width=7)
    dino = resized_dino(500)
    paste_shadow(base, dino, (230, 155), blur=18)
    draw_sparkles(draw, 52, 55)
    save(base, out)


def paste_clipped(base: Image.Image, overlay: Image.Image, xy: tuple[int, int], size: tuple[int, int], radius: int = 28) -> None:
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    ox = max(0, (size[0] - overlay.width) // 2)
    oy = max(0, size[1] - overlay.height)
    layer.alpha_composite(overlay, (ox, oy))
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0], size[1]), radius=radius, fill=255)
    layer.putalpha(Image.composite(layer.getchannel("A"), Image.new("L", size, 0), mask))
    base.alpha_composite(layer, xy)


def draw_plane_silhouette(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float = 1.0) -> None:
    body = (255, 245, 190)
    trim = (237, 101, 106)
    outline = (75, 86, 113)
    sx = scale
    draw.ellipse((cx - 220 * sx, cy - 48 * sx, cx + 235 * sx, cy + 52 * sx), fill=body, outline=outline, width=max(3, int(5 * sx)))
    draw.polygon(
        [(cx - 48 * sx, cy - 20 * sx), (cx + 58 * sx, cy - 178 * sx), (cx + 168 * sx, cy - 178 * sx), (cx + 74 * sx, cy - 16 * sx)],
        fill=(255, 213, 83),
        outline=outline,
    )
    draw.polygon(
        [(cx - 38 * sx, cy + 15 * sx), (cx + 90 * sx, cy + 140 * sx), (cx + 178 * sx, cy + 138 * sx), (cx + 70 * sx, cy + 24 * sx)],
        fill=(255, 196, 74),
        outline=outline,
    )
    draw.polygon(
        [(cx - 225 * sx, cy - 5 * sx), (cx - 330 * sx, cy - 95 * sx), (cx - 290 * sx, cy - 15 * sx)],
        fill=trim,
        outline=outline,
    )
    draw.rectangle((cx + 212 * sx, cy - 12 * sx, cx + 308 * sx, cy + 12 * sx), fill=outline)
    draw.ellipse((cx + 287 * sx, cy - 48 * sx, cx + 383 * sx, cy + 48 * sx), outline=outline, width=max(3, int(5 * sx)))
    draw.line((cx + 335 * sx, cy - 62 * sx, cx + 335 * sx, cy + 62 * sx), fill=outline, width=max(3, int(5 * sx)))
    draw.line((cx + 273 * sx, cy, cx + 397 * sx, cy), fill=outline, width=max(3, int(5 * sx)))
    draw.arc((cx + 275 * sx, cy - 72 * sx, cx + 395 * sx, cy + 72 * sx), start=20, end=160, fill=(255, 255, 255, 170), width=max(2, int(4 * sx)))


def dino_airplane_window(out: Path) -> None:
    base = gradient((101, 203, 247), (226, 244, 255)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw.ellipse((940, 70, 1045, 175), fill=(255, 226, 92, 225))
    draw_clouds(draw, 125, seed=61, count=6)
    draw_clouds(draw, 330, seed=62, count=5)
    for x, y, s in [(165, 500, 0.42), (1010, 420, 0.34)]:
        draw_plane_silhouette(draw, x, y, s)

    draw.rounded_rectangle((120, 385, 1165, 655), radius=80, fill=(255, 198, 72), outline=(227, 139, 66), width=8)
    draw.polygon([(520, 392), (700, 132), (870, 132), (715, 400)], fill=(255, 226, 90), outline=(72, 86, 115))
    draw.polygon([(470, 520), (720, 705), (920, 698), (680, 520)], fill=(255, 182, 74), outline=(72, 86, 115))
    draw.ellipse((96, 387, 270, 655), fill=(255, 238, 170), outline=(72, 86, 115), width=7)
    draw.rectangle((1125, 485, 1235, 530), fill=(72, 86, 115))
    draw.ellipse((1190, 438, 1285, 578), outline=(72, 86, 115), width=8)
    draw.line((1238, 418, 1238, 596), fill=(72, 86, 115), width=6)
    draw.line((1168, 508, 1302, 508), fill=(72, 86, 115), width=6)

    window = (690, 250, 1010, 478)
    draw.rounded_rectangle(window, radius=42, fill=(129, 219, 250), outline=(255, 255, 255), width=8)
    draw_clouds(draw, 286, seed=63, count=2)
    dino = resized_dino(345)
    paste_clipped(base, dino, (705, 215), (288, 258), radius=38)
    draw.rounded_rectangle(window, radius=42, outline=(255, 255, 255), width=8)
    draw.rectangle((150, 548, 1100, 612), fill=(244, 103, 107, 230))
    draw_sparkles(draw, 64, 55)
    save(base, out)


def dino_airplane_map(out: Path) -> None:
    base = gradient((118, 211, 248), (241, 249, 255)).convert("RGBA")
    draw = ImageDraw.Draw(base, "RGBA")
    draw_clouds(draw, 75, seed=71, count=5)
    draw_clouds(draw, 315, seed=72, count=4)
    draw.rounded_rectangle((65, 70, 1215, 660), radius=62, fill=(255, 211, 99), outline=(255, 247, 190), width=10)
    draw.rounded_rectangle((112, 122, 492, 440), radius=34, fill=(136, 221, 250), outline=(255, 255, 255), width=9)
    draw.ellipse((375, 155, 455, 235), fill=(255, 224, 92, 235))
    for x, y in [(170, 330), (275, 300), (385, 340)]:
        draw.polygon([(x, y - 40), (x + 58, y + 55), (x - 58, y + 55)], fill=(83, 157, 103), outline=(57, 126, 91))
    draw_magic_map(base, (620, 135, 1142, 566))
    draw.polygon([(565, 480), (805, 690), (1050, 690), (820, 480)], fill=(255, 180, 73), outline=(72, 86, 115))
    draw.rounded_rectangle((95, 470, 1110, 660), radius=38, fill=(255, 160, 74), outline=(224, 120, 62), width=7)
    dino = resized_dino(488)
    paste_shadow(base, dino, (212, 172), blur=18)
    draw_sparkles(draw, 73, 62)
    save(base, out)


def thumbnail_viaja(out: Path) -> None:
    base = fit_crop(Image.open(BACKGROUNDS / "iguazu_falls_fondo.png"), SIZE).convert("RGBA")
    overlay = Image.new("RGBA", SIZE, (20, 35, 70, 80))
    base.alpha_composite(overlay)
    draw = ImageDraw.Draw(base, "RGBA")
    for name, xy, sz in [
        ("great_wall_dinocho.png", (620, 70), (300, 190)),
        ("machu_picchu_dinocho.png", (910, 250), (300, 190)),
        ("great_barrier_reef_dinocho.png", (655, 460), (300, 190)),
    ]:
        panel = rounded_img(Image.open(SCENES / name), sz, 36)
        base.alpha_composite(panel, xy)
        draw.rounded_rectangle((xy[0], xy[1], xy[0] + sz[0], xy[1] + sz[1]), radius=36, outline=(255, 255, 255), width=6)
    dino = resized_dino(650)
    paste_shadow(base, dino, (45, 60), blur=20)
    draw.rounded_rectangle((455, 510, 1195, 670), radius=34, fill=(255, 214, 65, 235))
    draw_title(draw, "VIAJA DINOCHO", (495, 535), 660, 78, fill=(255, 255, 255))
    save(base, out)


def thumbnail_maravillas(out: Path) -> None:
    base = fit_crop(Image.open(BACKGROUNDS / "aurora_boreal_fondo.png"), SIZE).convert("RGBA")
    base.alpha_composite(Image.new("RGBA", SIZE, (22, 30, 68, 82)))
    draw = ImageDraw.Draw(base, "RGBA")
    for name, xy, sz in [
        ("iguazu_falls_dinocho.png", (560, 72), (310, 198)),
        ("great_wall_dinocho.png", (900, 92), (280, 178)),
        ("taj_mahal_dinocho.png", (710, 428), (310, 198)),
    ]:
        panel = rounded_img(Image.open(SCENES / name), sz, 36)
        base.alpha_composite(panel, xy)
        draw.rounded_rectangle((xy[0], xy[1], xy[0] + sz[0], xy[1] + sz[1]), radius=36, outline=(255, 255, 255), width=6)
    dino = resized_dino(650)
    paste_shadow(base, dino, (45, 60), blur=20)
    draw.rounded_rectangle((420, 520, 1210, 674), radius=34, fill=(239, 76, 111, 238))
    draw_title(draw, "QUÉ MARAVILLA", (465, 545), 705, 74, fill=(255, 255, 255))
    save(base, out)


def main() -> None:
    viaja_img = VIAJA / "03_assets" / "imagenes"
    viaja_mini = VIAJA / "03_assets" / "miniaturas"
    mar_img = MARAVILLAS / "03_assets" / "imagenes"
    mar_mini = MARAVILLAS / "03_assets" / "miniaturas"

    opening(viaja_img / "01_mapa_magico_apertura.png", seed=1)
    dino_packing(viaja_img / "02_dinocho_armando_maleta.png")
    dino_leaving_home(viaja_img / "03_dinocho_sale_a_viajar.png")
    dino_bus_window(viaja_img / "04_dinocho_autobus_ventana.png")
    dino_airplane_window(viaja_img / "04_dinocho_avioneta_ventana.png")
    transition(viaja_img / "20_transicion_huellitas_mapa.png")
    dino_bus_map(viaja_img / "35_dinocho_mapa_en_autobus.png")
    dino_airplane_map(viaja_img / "35_dinocho_mapa_en_avioneta.png")
    closing(viaja_img / "99_vuelta_a_casa.png")
    thumbnail_viaja(viaja_mini / "miniatura_dinocho_viaja_por_el_mundo.png")

    opening(mar_img / "01_mapa_magico_apertura.png", seed=2)
    recap(mar_img / "20_recap_agua_piedra_cielo_flor.png")
    care(mar_img / "50_dinocho_cuida_flor_y_papel.png")
    closing(mar_img / "99_vuelta_a_casa.png")
    thumbnail_maravillas(mar_mini / "miniatura_dinocho_maravillas.png")


if __name__ == "__main__":
    main()
