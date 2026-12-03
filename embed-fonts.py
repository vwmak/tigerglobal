#!/usr/bin/env python3
"""Download the page's webfonts and emit them as a self-contained @font-face block.

The standalone dashboard is read off a mapped network drive inside the firm,
where fonts.googleapis.com is often unreachable. A <link> to a stylesheet is
render-blocking, so when that request hangs rather than failing fast the
browser can show nothing at all. Embedding the fonts as data: URIs removes the
page's last network dependency, so it renders identically offline.

Only the latin and latin-ext subsets are kept; the page is English and the
other subsets would triple the file for glyphs it never shows.

Usage: python3 embed-fonts.py <google-fonts-css-url> <output.css>
"""
import base64
import hashlib
import re
import sys
import urllib.request

# Google serves woff2 only to UAs it believes support it.
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
KEEP = ("/* latin */", "/* latin-ext */")


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def build(css_url: str, out_path: str) -> None:
    css = fetch(css_url).decode("utf-8")

    # Each @font-face is preceded by a /* subset */ comment on its own line.
    blocks = re.findall(r"(/\* [a-z-]+ \*/)\s*(@font-face \{.*?\})", css, re.S)
    kept = [(s, b) for s, b in blocks if s in KEEP]
    if not kept:
        sys.exit("No latin subsets found — the upstream CSS format changed.")

    # Archivo and IBM Plex Sans are variable fonts: Google serves the SAME
    # woff2 for every weight we ask for. Embedding it once per weight would
    # triple the payload, so group identical files and emit a single
    # @font-face carrying a weight RANGE, which is how variable fonts are
    # meant to be declared.
    faces, total = {}, 0
    for subset, block in kept:
        m = re.search(r"src: url\((https://[^)]+\.woff2)\)", block)
        if not m:
            continue
        raw = fetch(m.group(1))
        fam = re.search(r"font-family: '([^']+)'", block).group(1)
        wgt = int(re.search(r"font-weight: (\d+)", block).group(1))
        key = (fam, subset, hashlib.sha256(raw).hexdigest())
        if key in faces:
            faces[key]["weights"].append(wgt)
            continue
        total += len(raw)
        faces[key] = {"block": block, "url": m.group(1), "raw": raw,
                      "weights": [wgt], "fam": fam, "subset": subset}

    out = []
    for f in faces.values():
        lo, hi = min(f["weights"]), max(f["weights"])
        rng = str(lo) if lo == hi else f"{lo} {hi}"
        print(f"  {f['fam']:16} {rng:9} {f['subset'][3:-3]:9} "
              f"{len(f['raw']):>7,} bytes")
        # Drop font-stretch: it is a variable-font artefact, and some engines
        # reject the whole rule when it appears alongside a static src.
        body = re.sub(r"\s*font-stretch: [^;]+;", "", f["block"])
        body = re.sub(r"font-weight: \d+;", f"font-weight: {rng};", body)
        b64 = base64.b64encode(f["raw"]).decode("ascii")
        body = body.replace(f"url({f['url']})",
                            f"url(data:font/woff2;base64,{b64})")
        out.append(body)

    text = "\n".join(out) + "\n"
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"\n{len(faces)} faces, {total:,} bytes of font data "
          f"-> {len(text):,} bytes of CSS ({out_path})")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2])
