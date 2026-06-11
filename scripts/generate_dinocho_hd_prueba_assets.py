from __future__ import annotations

import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps


ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "Videos" / "Dinocho_Viaja_por_el_Mundo_HD_Prueba"
SOURCE_DIR = PROJECT / "03_assets" / "fondos_hd"
OUT_DIR = PROJECT / "03_assets" / "imagenes"
PREVIEW_DIR = PROJECT / "03_assets" / "previews"
DOC_DIR = PROJECT / "01_documentos"
DINOCHO = ROOT / "Canal" / "01_branding" / "personajes" / "dinocho" / "recortes" / "dinocho_canonico_fullbody_transparente_recortado.png"
W, H = 1920, 1080
USER_AGENT = "PadresEnAccionDinochoAssetTest/1.0 (local test)"


@dataclass(frozen=True)
class Source:
    key: str
    title: str
    slug: str
    source_url: str = ""


SOURCES = {
    "world_map": Source("world_map", "File:Whole world - land and oceans 12000.jpg", "world_map"),
    "packing": Source("packing", "File:Packing for a Family Vacation.jpg", "packing"),
    "airport": Source("airport", "File:Helsinki airport departure hall 1.jpg", "airport_departure"),
    "plane": Source("plane", "File:Cessna 172L Skyhawk 'N2857Q' (13201181063).jpg", "cessna_sky"),
    "plane_window": Source("plane_window", "File:Plane Window (Unsplash).jpg", "plane_window_clouds"),
    "iguazu": Source("iguazu", "File:Iguazu National Park Falls.jpg", "iguazu"),
    "grand_canyon": Source(
        "grand_canyon",
        "File:Grand Canyon (Arizona, USA), South Rim nahe Tusayan -- 2012 -- 5801.jpg",
        "grand_canyon",
    ),
    "aurora": Source("aurora", "File:Aurora borealis over Eielson Air Force Base, Alaska.jpg", "aurora"),
    "great_wall": Source("great_wall", "File:The Great Wall of China at Jinshanling-edit.jpg", "great_wall"),
    "chichen": Source("chichen", "File:Chichen Itza 2.jpg", "chichen_itza"),
    "machu": Source("machu", "File:99 - Machu Picchu - Juin 2009.jpg", "machu_picchu"),
    "taj": Source("taj", "File:Taj Mahal.jpg", "taj_mahal"),
    "petra": Source("petra", "File:The Petra Treasury (53246113076).jpg", "petra"),
    "reef": Source("reef", "File:Great barrier reef.JPG", "great_barrier_reef"),
    "meadow": Source("meadow", "File:Meadow Flowers.jpg", "meadow_flowers"),
    "home": Source("home", "File:Cottage Garden in Berkeley.jpg", "home_garden"),
}


SCENES = [
    ("hd_01_mapa_magico_apertura.png", "world_map", 0.50, (1365, 1015), 0.54, 0.50, "warm"),
    ("hd_02_dinocho_armando_maleta.png", "packing", 0.48, (1370, 1015), 0.52, 0.55, "warm"),
    ("hd_03_dinocho_sale_a_viajar.png", "airport", 0.45, (1470, 1010), 0.50, 0.54, "warm"),
    ("hd_04_dinocho_avioneta_ventana.png", "plane_window", 0.44, (1195, 1010), 0.50, 0.55, "sky"),
    ("hd_iguazu_falls_dinocho.png", "iguazu", 0.51, (1360, 1025), 0.52, 0.54, "warm"),
    ("hd_grand_canyon_dinocho.png", "grand_canyon", 0.51, (1375, 1025), 0.50, 0.55, "warm"),
    ("hd_aurora_boreal_dinocho.png", "aurora", 0.50, (1370, 1025), 0.50, 0.56, "cool"),
    ("hd_35_dinocho_mapa_en_avioneta.png", "plane_window", 0.44, (720, 1010), 0.50, 0.55, "sky"),
    ("hd_20_transicion_huellitas_mapa.png", "world_map", 0.50, (1290, 1015), 0.54, 0.52, "warm"),
    ("hd_great_wall_dinocho.png", "great_wall", 0.50, (1395, 1030), 0.52, 0.55, "warm"),
    ("hd_chichen_itza_dinocho.png", "chichen", 0.50, (1455, 1025), 0.54, 0.54, "warm"),
    ("hd_machu_picchu_dinocho.png", "machu", 0.50, (1395, 1025), 0.54, 0.54, "warm"),
    ("hd_50_dinocho_cuida_flor_y_papel.png", "meadow", 0.48, (455, 1015), 0.48, 0.58, "warm"),
    ("hd_taj_mahal_dinocho.png", "taj", 0.50, (1370, 1025), 0.54, 0.54, "warm"),
    ("hd_petra_dinocho.png", "petra", 0.51, (1370, 1025), 0.52, 0.55, "warm"),
    ("hd_great_barrier_reef_dinocho.png", "reef", 0.49, (1370, 1015), 0.52, 0.54, "sky"),
    ("hd_99_vuelta_a_casa.png", "home", 0.48, (445, 1010), 0.48, 0.58, "warm"),
]


def main() -> None:
    for path in (SOURCE_DIR, OUT_DIR, PREVIEW_DIR, DOC_DIR):
        path.mkdir(parents=True, exist_ok=True)

    source_info = load_or_download_sources()
    dino = Image.open(DINOCHO).convert("RGBA")

    for filename, source_key, dino_scale, dino_pos, focal_x, focal_y, tone in SCENES:
        bg = Image.open(SOURCE_DIR / f"{SOURCES[source_key].slug}.jpg").convert("RGB")
        frame = cover_crop(bg, (W, H), focal_x, focal_y)
        frame = polish_background(frame, tone)
        frame = add_depth_overlay(frame)

        if filename in {"hd_04_dinocho_avioneta_ventana.png", "hd_35_dinocho_mapa_en_avioneta.png"}:
            draw_cabin_floor(frame)
        if filename == "hd_03_dinocho_sale_a_viajar.png":
            draw_airport_travel_props(frame)
        if filename == "hd_iguazu_falls_dinocho.png":
            draw_viewing_deck(frame)
        if filename == "hd_35_dinocho_mapa_en_avioneta.png":
            draw_travel_map_card(frame)
        if filename == "hd_20_transicion_huellitas_mapa.png":
            draw_route_overlay(frame)
        if filename == "hd_50_dinocho_cuida_flor_y_papel.png":
            draw_care_props(frame)
        if filename == "hd_04_dinocho_avioneta_ventana.png":
            draw_plane_window_cues(frame)
        if filename == "hd_great_barrier_reef_dinocho.png":
            draw_reef_deck(frame)

        composite_dinocho(frame, dino, dino_scale, dino_pos)
        frame.save(OUT_DIR / filename, quality=95)

    write_contact_sheet()
    write_sources(source_info)
    print(f"Assets HD de prueba listos en: {OUT_DIR}")
    print(f"Preview: {PREVIEW_DIR / 'contact_sheet_hd_prueba.jpg'}")


def load_or_download_sources() -> dict:
    manifest_path = DOC_DIR / "fuentes_fondos_hd.json"
    manifest: dict[str, dict] = {}
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    for key, source in SOURCES.items():
        out = SOURCE_DIR / f"{source.slug}.jpg"
        if out.exists() and key in manifest:
            continue

        print(f"Descargando fondo HD: {source.title}")
        info = fetch_commons_info(source.title)
        download_url = info.get("thumburl") or info.get("url")
        if not download_url:
            raise RuntimeError(f"No encontre URL descargable para {source.title}")
        download_file(download_url, out)
        manifest[key] = {
            "title": source.title,
            "file_page": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(source.title.replace(' ', '_'), safe=':/()_-.')}",
            "downloaded_from": download_url,
            "width": info.get("thumbwidth") or info.get("width"),
            "height": info.get("thumbheight") or info.get("height"),
            "license": metadata_value(info, "LicenseShortName"),
            "artist": clean_html(metadata_value(info, "Artist")),
            "credit": clean_html(metadata_value(info, "Credit")),
        }
        time.sleep(0.2)

    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    return manifest


def fetch_commons_info(title: str) -> dict:
    params = {
        "action": "query",
        "format": "json",
        "prop": "imageinfo",
        "titles": title,
        "iiprop": "url|size|mime|extmetadata",
        "iiurlwidth": "2560",
    }
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(request(url), timeout=60) as response:
        data = json.load(response)
    page = next(iter(data["query"]["pages"].values()))
    if "missing" in page:
        raise RuntimeError(f"No existe en Commons: {title}")
    return page["imageinfo"][0]


def request(url: str) -> urllib.request.Request:
    return urllib.request.Request(url, headers={"User-Agent": USER_AGENT})


def download_file(url: str, output: Path) -> None:
    last_error: Exception | None = None
    for attempt in range(1, 7):
        try:
            with urllib.request.urlopen(request(url), timeout=120) as response:
                output.write_bytes(response.read())
            return
        except urllib.error.HTTPError as error:
            last_error = error
            wait = int(error.headers.get("Retry-After") or min(90, 8 * attempt))
            print(f"  HTTP {error.code}; reintento {attempt}/6 en {wait}s")
            time.sleep(wait)
        except urllib.error.URLError as error:
            last_error = error
            wait = min(45, 5 * attempt)
            print(f"  Error de red; reintento {attempt}/6 en {wait}s")
            time.sleep(wait)
    raise RuntimeError(f"No pude descargar {url}: {last_error}")


def metadata_value(info: dict, key: str) -> str:
    return ((info.get("extmetadata") or {}).get(key) or {}).get("value", "")


def clean_html(value: str) -> str:
    value = re.sub(r"<[^>]+>", "", value or "")
    return html.unescape(value).strip()


def cover_crop(img: Image.Image, size: tuple[int, int], focal_x: float = 0.5, focal_y: float = 0.5) -> Image.Image:
    img = ImageOps.exif_transpose(img).convert("RGB")
    target_w, target_h = size
    src_w, src_h = img.size
    scale = max(target_w / src_w, target_h / src_h)
    resized = img.resize((round(src_w * scale), round(src_h * scale)), Image.Resampling.LANCZOS)
    crop_w, crop_h = resized.size
    left = clamp(round(crop_w * focal_x - target_w / 2), 0, max(0, crop_w - target_w))
    top = clamp(round(crop_h * focal_y - target_h / 2), 0, max(0, crop_h - target_h))
    return resized.crop((left, top, left + target_w, top + target_h))


def clamp(value: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, value))


def polish_background(img: Image.Image, tone: str) -> Image.Image:
    img = ImageEnhance.Color(img).enhance(1.18)
    img = ImageEnhance.Contrast(img).enhance(1.05)
    img = ImageEnhance.Brightness(img).enhance(1.04)
    if tone == "cool":
        overlay = Image.new("RGB", img.size, (18, 38, 75))
        img = Image.blend(img, overlay, 0.05)
    elif tone == "sky":
        overlay = Image.new("RGB", img.size, (75, 150, 210))
        img = Image.blend(img, overlay, 0.04)
    else:
        overlay = Image.new("RGB", img.size, (255, 212, 136))
        img = Image.blend(img, overlay, 0.04)
    return img.convert("RGBA")


def add_depth_overlay(img: Image.Image) -> Image.Image:
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    for y in range(H):
        alpha = round(80 * (y / H) ** 2)
        draw.line((0, y, W, y), fill=(0, 0, 0, alpha))
    return Image.alpha_composite(img, overlay)


def composite_dinocho(frame: Image.Image, dino: Image.Image, scale: float, center_bottom: tuple[int, int]) -> None:
    target_h = round(H * scale)
    target_w = round(dino.width * target_h / dino.height)
    character = dino.resize((target_w, target_h), Image.Resampling.LANCZOS)

    cx, bottom = center_bottom
    x = round(cx - target_w / 2)
    y = round(bottom - target_h)

    alpha = character.getchannel("A")
    shadow = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    shadow_mask = Image.new("L", (target_w, target_h), 0)
    shadow_mask.paste(alpha)
    shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(16))
    shadow_layer = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 115))
    shadow.paste(shadow_layer, (x + 18, y + 24), shadow_mask)

    ellipse = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    edraw = ImageDraw.Draw(ellipse)
    edraw.ellipse((x + target_w * 0.12, bottom - 34, x + target_w * 0.88, bottom + 10), fill=(0, 0, 0, 92))
    ellipse = ellipse.filter(ImageFilter.GaussianBlur(12))

    glow = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    glow_mask = alpha.filter(ImageFilter.GaussianBlur(7))
    glow_layer = Image.new("RGBA", (target_w, target_h), (255, 255, 230, 55))
    glow.paste(glow_layer, (x, y), glow_mask)

    frame.alpha_composite(ellipse)
    frame.alpha_composite(shadow)
    frame.alpha_composite(glow)

    # A thin foreground contact shadow helps the feet read as planted after zoom/pan.
    foot = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    fdraw = ImageDraw.Draw(foot)
    fdraw.ellipse((x + target_w * 0.27, bottom - 18, x + target_w * 0.72, bottom + 4), fill=(0, 0, 0, 80))
    foot = foot.filter(ImageFilter.GaussianBlur(7))
    frame.alpha_composite(foot)
    frame.alpha_composite(character, (x, y))


def draw_travel_map_card(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    card = (1040, 330, 1755, 740)
    draw.rounded_rectangle(card, radius=34, fill=(255, 242, 184, 218), outline=(255, 255, 255, 230), width=6)
    route = [(1100, 660), (1220, 520), (1360, 600), (1480, 430), (1635, 540), (1710, 390)]
    draw.line(route, fill=(214, 80, 90, 230), width=8, joint="curve")
    for x, y in route:
        draw.ellipse((x - 15, y - 15, x + 15, y + 15), fill=(255, 255, 255, 240), outline=(214, 80, 90, 230), width=5)
    for x, y in [(1160, 420), (1420, 470), (1600, 665)]:
        draw.polygon([(x, y - 55), (x - 60, y + 45), (x + 60, y + 45)], fill=(57, 153, 112, 230))


def draw_airport_travel_props(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    # Simple travel props near Dinocho help the terminal read as an intentional departure scene.
    x, y = 1595, 808
    draw.rounded_rectangle((x, y, x + 112, y + 162), radius=20, fill=(244, 94, 89, 232), outline=(255, 255, 255, 140), width=4)
    draw.rectangle((x + 40, y - 45, x + 72, y + 8), fill=(70, 92, 112, 230))
    draw.rounded_rectangle((x + 18, y + 32, x + 94, y + 58), radius=10, fill=(255, 206, 92, 220))
    draw.ellipse((x + 17, y + 153, x + 37, y + 173), fill=(38, 48, 58, 230))
    draw.ellipse((x + 76, y + 153, x + 96, y + 173), fill=(38, 48, 58, 230))
    draw.rounded_rectangle((x - 68, y + 95, x - 2, y + 143), radius=16, fill=(88, 182, 214, 220))
    draw.arc((x - 52, y + 62, x - 18, y + 112), start=180, end=360, fill=(255, 255, 255, 210), width=5)


def draw_viewing_deck(frame: Image.Image) -> None:
    overlay = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    deck = [(845, 850), (1920, 760), (1920, 1080), (750, 1080)]
    draw.polygon(deck, fill=(126, 88, 54, 222))
    for y in range(840, 1100, 58):
        draw.line((740, y, 1920, y - 100), fill=(190, 145, 89, 210), width=6)
    for x in range(850, 1970, 180):
        draw.line((x, 1080, x + 410, 800), fill=(86, 58, 38, 185), width=6)
    draw.line((820, 810, 1920, 700), fill=(72, 66, 56, 230), width=15)
    for x in range(880, 1880, 170):
        draw.rounded_rectangle((x, 750, x + 24, 985), radius=8, fill=(72, 66, 56, 230))
    draw.line((820, 745, 1920, 640), fill=(255, 255, 255, 135), width=5)
    frame.alpha_composite(overlay.filter(ImageFilter.GaussianBlur(0.25)))


def draw_route_overlay(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    route = [(250, 790), (470, 610), (710, 720), (980, 430), (1270, 600), (1630, 390)]
    draw.line(route, fill=(255, 96, 90, 180), width=9, joint="curve")
    for x, y in route:
        draw.ellipse((x - 18, y - 18, x + 18, y + 18), fill=(255, 255, 255, 220), outline=(255, 96, 90, 210), width=5)
    for x, y in [(430, 430), (860, 540), (1450, 720)]:
        draw.ellipse((x - 72, y - 72, x + 72, y + 72), fill=(255, 230, 106, 120))


def draw_care_props(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    draw.rounded_rectangle((1120, 760, 1255, 835), radius=14, fill=(255, 255, 255, 220))
    draw.line((1138, 787, 1236, 787), fill=(62, 161, 124, 190), width=5)
    draw.line((1138, 812, 1210, 812), fill=(62, 161, 124, 150), width=5)
    for x, y, color in [(1310, 805, (255, 96, 143)), (1375, 770, (255, 207, 73)), (1435, 815, (111, 197, 120))]:
        draw.line((x, y + 65, x, y + 12), fill=(60, 130, 80, 210), width=5)
        draw.ellipse((x - 27, y - 27, x + 27, y + 27), fill=color + (220,))


def draw_cabin_floor(frame: Image.Image) -> None:
    overlay = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rounded_rectangle((0, 770, W, 1120), radius=80, fill=(34, 42, 50, 128))
    draw.rounded_rectangle((145, 820, 1110, 1065), radius=46, fill=(62, 78, 91, 104))
    draw.line((130, 860, 1130, 860), fill=(255, 255, 255, 70), width=4)
    overlay = overlay.filter(ImageFilter.GaussianBlur(1.2))
    frame.alpha_composite(overlay)


def draw_plane_window_cues(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    route = [(1275, 620), (1385, 548), (1505, 600), (1630, 500)]
    draw.line(route, fill=(255, 228, 98, 150), width=5, joint="curve")
    for x, y in route:
        draw.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(255, 255, 255, 180), outline=(255, 186, 72, 155), width=3)
    draw_simple_plane(draw, 1535, 430, 0.46)
    for x, y in [(260, 230), (360, 310), (1530, 250), (1660, 360), (1230, 180)]:
        draw.line((x - 13, y, x + 13, y), fill=(255, 244, 160, 160), width=4)
        draw.line((x, y - 13, x, y + 13), fill=(255, 244, 160, 160), width=4)


def draw_simple_plane(draw: ImageDraw.ImageDraw, x: int, y: int, scale: float) -> None:
    body = [
        (x - 110 * scale, y),
        (x + 80 * scale, y - 24 * scale),
        (x + 120 * scale, y),
        (x + 80 * scale, y + 24 * scale),
    ]
    wing = [
        (x - 20 * scale, y - 4 * scale),
        (x + 38 * scale, y - 95 * scale),
        (x + 78 * scale, y - 83 * scale),
        (x + 28 * scale, y + 5 * scale),
    ]
    tail = [
        (x - 88 * scale, y - 2 * scale),
        (x - 132 * scale, y - 62 * scale),
        (x - 92 * scale, y - 45 * scale),
    ]
    draw.polygon(body, fill=(255, 222, 76, 222), outline=(104, 91, 62))
    draw.polygon(wing, fill=(255, 111, 91, 210), outline=(104, 91, 62))
    draw.polygon(tail, fill=(255, 111, 91, 210), outline=(104, 91, 62))
    draw.ellipse((x + 103 * scale, y - 20 * scale, x + 145 * scale, y + 20 * scale), outline=(60, 70, 80), width=max(2, round(3 * scale)))


def draw_reef_deck(frame: Image.Image) -> None:
    overlay = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    deck = [(0, 862), (1920, 740), (1920, 1080), (0, 1080)]
    draw.polygon(deck, fill=(132, 92, 54, 214))
    for y in range(845, 1100, 62):
        draw.line((0, y, 1920, y - 122), fill=(198, 155, 91, 205), width=7)
    for x in range(-120, 2050, 180):
        draw.line((x, 1080, x + 520, 790), fill=(94, 62, 38, 178), width=7)
    draw.line((0, 760, 1920, 610), fill=(80, 68, 53, 230), width=16)
    for x in range(70, 1900, 210):
        draw.rounded_rectangle((x, 690, x + 28, 980), radius=10, fill=(80, 68, 53, 230))
    draw.line((0, 690, 1920, 540), fill=(255, 255, 255, 130), width=5)
    overlay = overlay.filter(ImageFilter.GaussianBlur(0.3))
    frame.alpha_composite(overlay)


def draw_plane_sparkles(frame: Image.Image) -> None:
    draw = ImageDraw.Draw(frame)
    for x, y in [(260, 230), (360, 310), (1530, 250), (1660, 360), (1230, 180)]:
        draw.line((x - 18, y, x + 18, y), fill=(255, 244, 160, 190), width=5)
        draw.line((x, y - 18, x, y + 18), fill=(255, 244, 160, 190), width=5)


def write_contact_sheet() -> None:
    files = [OUT_DIR / scene[0] for scene in SCENES]
    thumb_w, thumb_h = 430, 242
    cols = 4
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 32)), "white")
    draw = ImageDraw.Draw(sheet)
    for idx, file_path in enumerate(files):
        img = Image.open(file_path).convert("RGB")
        img.thumbnail((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x = (idx % cols) * thumb_w
        y = (idx // cols) * (thumb_h + 32)
        sheet.paste(img, (x, y))
        draw.text((x + 8, y + thumb_h + 6), file_path.stem.replace("hd_", ""), fill=(30, 30, 30))
    sheet.save(PREVIEW_DIR / "contact_sheet_hd_prueba.jpg", quality=92)


def write_sources(source_info: dict) -> None:
    lines = [
        "# Fuentes fondos HD prueba",
        "",
        "Fondos descargados para una prueba visual interna. Las escenas finales del proyecto original no se borraron.",
        "",
    ]
    for key, item in source_info.items():
        lines.append(f"- {key}: [{item['title']}]({item['file_page']})")
        lines.append(f"  Licencia: {item.get('license') or 'Dato faltante'}")
        if item.get("artist"):
            lines.append(f"  Autor/credito: {item['artist']}")
        lines.append("")
    (DOC_DIR / "fuentes_fondos_hd.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
