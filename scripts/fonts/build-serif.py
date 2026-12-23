# Cut Source Serif 4 down to what the site uses. Run once, and again only to change the range.
#   python3 -m venv v && v/bin/pip install fonttools brotli
#   v/bin/python scripts/fonts/build-serif.py
# In:  scripts/fonts/source-serif-4-latin.woff2, the Latin subset from Google Fonts (weight 200-900, optical size 8-60).
# Out: public/assets/fonts/
#      fobc-serif-latin.woff2  weight 400-600, optical size 20-60, still variable (53 KB, was 122 KB)
#      fobc-serif-date.woff2   digits only, weight 300 at the largest optical size, for event dates (2 KB)
# "Source" is a reserved name under the Open Font License, so the cut-down files are named FOBC Serif.
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FEATURES = ["ccmp", "kern", "liga", "locl", "mark", "mkmk", "pnum", "tnum"]


def reload(font):
    data = io.BytesIO()
    font.flavor = None
    font.save(data)
    data.seek(0)
    return TTFont(data, lazy=False)


def cut(source, out, limits, chars=None, style="Regular"):
    font = reload(TTFont(source, lazy=False))
    font = reload(instancer.instantiateVariableFont(font, limits))
    options = subset.Options()
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.hinting = False
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[ord(c) for c in chars] if chars else list(font.getBestCmap()))
    subsetter.subset(font)
    names = font["name"]
    for name_id in (16, 17, 21, 22, 25):
        names.removeNames(nameID=name_id)
    for name_id, text in {1: "FOBC Serif", 2: style, 3: f"FOBC Serif {style}", 4: f"FOBC Serif {style}", 6: f"FOBCSerif-{style}",
                          10: "Cut from Source Serif 4 by Adobe (Frank Griesshammer) for bcfintech.org; see NOTICE.md."}.items():
        names.setName(text, name_id, 3, 1, 0x409)
    font.flavor = "woff2"
    font.save(out)


source = Path(__file__).with_name("source-serif-4-latin.woff2")
folder = Path(__file__).parents[2] / "public" / "assets" / "fonts"
cut(source, f"{folder}/fobc-serif-latin.woff2", {"wght": (400, 400, 600), "opsz": (20, 20, 60)})
cut(source, f"{folder}/fobc-serif-date.woff2", {"wght": 300, "opsz": 60}, chars="0123456789", style="Light")
