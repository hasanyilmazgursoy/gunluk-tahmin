"""Fetch Wikimedia Commons images for puzzles.

Downloads a rendition whose longer side is at most 1280px, re-encodes it as WebP with all metadata
removed (EXIF/IPTC/XMP can hold GPS data or a title that gives away the answer),
and prints the attribution fields to copy into web/src/data/puzzles.json.

Usage:
    py tools/fetch_images.py tools/images.json

images.json:
    [{"out": "p01", "file": "File:Example.jpg"}, ...]
"""

from __future__ import annotations

import html
import io
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

API = "https://commons.wikimedia.org/w/api.php"
USER_AGENT = "gunluk-tahmin/0.1 (https://github.com/hasanyilmazgursoy/gunluk-tahmin)"
OUT_DIR = Path(__file__).resolve().parent.parent / "web" / "public" / "images"
MAX_SIDE = 1280
MAX_BYTES = 200_000
# unknown != allowed: anything else is rejected.
ALLOWED_LICENSE = re.compile(r"^(CC0|Public domain|CC BY(-SA)? \d\.\d)$")


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def api(params: dict[str, str | int]) -> dict:
    query = urllib.parse.urlencode({**params, "format": "json", "formatversion": 2})
    return json.loads(get(f"{API}?{query}"))


def meta_text(meta: dict, key: str) -> str:
    raw = meta.get(key, {}).get("value", "")
    return html.unescape(re.sub(r"<[^>]+>", "", raw)).strip()


def to_srgb(img: Image.Image) -> Image.Image:
    icc = img.info.get("icc_profile")
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            dst = ImageCms.createProfile("sRGB")
            return ImageCms.profileToProfile(img, src, dst, outputMode="RGB")
        except ImageCms.PyCMSError:
            pass
    return img.convert("RGB")


def encode_webp(img: Image.Image) -> tuple[bytes, Image.Image]:
    """Lowers quality first, then size, until the file fits MAX_BYTES."""
    data, sized = b"", img
    for scale in (1.0, 0.9, 0.8):
        if scale < 1:
            sized = img.resize((round(img.width * scale), round(img.height * scale)), Image.Resampling.LANCZOS)
        for quality in (80, 74, 68, 62):
            buf = io.BytesIO()
            # No exif/icc_profile/xmp arguments: nothing but pixels is written.
            sized.save(buf, "WEBP", quality=quality, method=6)
            data = buf.getvalue()
            if len(data) <= MAX_BYTES:
                return data, sized
    return data, sized


def fetch(entry: dict[str, str]) -> dict:
    data = api(
        {
            "action": "query",
            "prop": "imageinfo",
            "titles": entry["file"],
            "iiprop": "url|size|extmetadata",
            "iiurlwidth": MAX_SIDE,
        }
    )
    page = data["query"]["pages"][0]
    if "imageinfo" not in page:
        raise SystemExit(f"{entry['file']}: not found")
    info = page["imageinfo"][0]
    meta = info["extmetadata"]

    license_name = meta_text(meta, "LicenseShortName")
    if not ALLOWED_LICENSE.match(license_name):
        raise SystemExit(f"{entry['file']}: license not allowed: {license_name!r}")

    # Commons upscales thumbnails of small originals; use the original instead.
    url = info["url"] if info["width"] <= MAX_SIDE else info["thumburl"]
    img = Image.open(io.BytesIO(get(url)))
    img = ImageOps.exif_transpose(img)  # apply rotation before metadata is dropped
    img = to_srgb(img)
    scale = MAX_SIDE / max(img.width, img.height)
    if scale < 1:
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.Resampling.LANCZOS)

    webp, img = encode_webp(img)
    out = OUT_DIR / f"{entry['out']}.webp"
    out.write_bytes(webp)
    if len(webp) > MAX_BYTES:
        print(f"warning: {out.name} is {len(webp)} bytes (limit {MAX_BYTES})", file=sys.stderr)

    return {
        "out": entry["out"],
        "image": {
            "src": f"/images/{out.name}",
            "width": img.width,
            "height": img.height,
            "author": meta_text(meta, "Artist"),
            "license": license_name,
            # Links must be https to pass the app's URL allowlist.
            "licenseUrl": meta_text(meta, "LicenseUrl").replace("http://", "https://", 1) or None,
            "sourceUrl": info["descriptionurl"],
        },
        "bytes": len(webp),
        "description": meta_text(meta, "ImageDescription")[:240],
    }


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    entries = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    results = [fetch(e) for e in entries]
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(results, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
