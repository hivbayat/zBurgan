# -*- coding: utf-8 -*-
"""Download Google Fonts woff2 (cyrillic + latin) for local hosting."""
import re
import urllib.request
from pathlib import Path

ROOT = Path(r"C:\proeckt\zBurGan")
FONTS = ROOT / "fonts"
FONTS.mkdir(exist_ok=True)

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

FAMILIES = {
    "unbounded": ("Unbounded:wght@300;400;500", [300, 400, 500]),
    "golos": ("Golos+Text:wght@400;500;600", [400, 500, 600]),
}

css_out = []
for slug, (spec, weights) in FAMILIES.items():
    url = f"https://fonts.googleapis.com/css2?family={spec}&display=swap"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    css = urllib.request.urlopen(req, timeout=40).read().decode("utf-8")
    # blocks look like: /* cyrillic */ @font-face { font-family: 'X'; font-style: normal; font-weight: 300; src: url(...) format('woff2'); unicode-range: U+0301, U+0400-045F, ...; }
    blocks = re.findall(r"/\*\s*([a-z-]+)\s*\*/\s*(@font-face\s*\{[^}]*\})", css)
    seen = set()
    for subset, block in blocks:
        if subset not in ("cyrillic", "latin", "latin-ext"):
            continue
        w = re.search(r"font-weight:\s*(\d+)", block).group(1)
        src = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        if (subset, w) in seen:
            continue
        seen.add((subset, w))
        if int(w) not in weights:
            continue
        fname = f"{slug}-{w}-{subset}.woff2"
        data = urllib.request.urlopen(urllib.request.Request(src, headers={"User-Agent": UA}), timeout=40).read()
        (FONTS / fname).write_bytes(data)
        ur = re.search(r"unicode-range:\s*([^;]+);", block).group(1).strip()
        family = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        css_out.append(
            "@font-face {\n"
            f"  font-family: '{family}';\n"
            "  font-style: normal;\n"
            f"  font-weight: {w};\n"
            "  font-display: swap;\n"
            f"  src: url('../fonts/{fname}') format('woff2');\n"
            f"  unicode-range: {ur};\n"
            "}"
        )
        print(f"{fname}: {len(data)//1024} KB")

# keep order: family, weight, subset(cyrillic first per weight is irrelevant)
(FONTS / "fonts.css").write_text("\n".join(css_out) + "\n", encoding="utf-8")
print("faces:", len(css_out))
