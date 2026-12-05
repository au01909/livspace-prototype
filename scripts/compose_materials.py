# Builds public/kitchen-materials/*.webp: the Warm wood sample kitchen re-textured with every
# cabinet x countertop x backsplash x handle combination (81 images). Layout and lighting stay fixed.
#
# Usage: put kitchen-style-wood.jpg and the swatch-*.jpg images (from src/assets, downloaded from
# their asset URLs) in <work>/imgs/, then:
#   python3 scripts/compose_materials.py <work> all public/kitchen-materials
# Modes: masks (region overlay), preview (4 sample combos), all.
# Requires: pip install pillow numpy

"""Material re-texturing of the Warm wood sample kitchen.

The base photo keeps its exact layout and lighting; each surface region (cabinets, countertop,
backsplash, handles) is re-textured with the chosen swatch, using the base luminance as shading.
Options that match the base (oak, sintered stone, stone slab, brass) keep the original pixels.
"""
import itertools, json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else "preview"
OUTDIR = sys.argv[3] if len(sys.argv) > 3 else f"{S}/out/composites"
W, H = 1536, 1024

base_img = Image.open(f"{S}/imgs/kitchen-style-wood.jpg").convert("RGB")
base = np.asarray(base_img).astype(np.float32) / 255.0
L = base[..., 0] * 0.299 + base[..., 1] * 0.587 + base[..., 2] * 0.114


def polys(*ps):
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for p in ps:
        if len(p) == 4 and all(isinstance(v, (int, float)) for v in p):
            d.rectangle(p, fill=255)
        else:
            d.polygon(p, fill=255)
    return np.asarray(m).astype(np.float32) / 255.0


# ---- geometry (full-resolution pixel coordinates of the Warm wood image) ----
FRIDGE = polys([(1354, 198), (1406, 62), (1536, 10), (1536, 1024), (1310, 1024), (1313, 470), (1330, 205)])
HOOD = polys([(768, 0), (859, 0), (859, 142), (958, 212), (958, 243), (668, 243), (668, 212), (768, 142)])
HOB = polys((668, 450, 968, 490))
SINK = polys([(68, 594), (262, 513), (432, 513), (306, 600)])
FAUCET = polys((122, 418, 246, 556))
OBJECTS = polys(
    (382, 326, 452, 460),   # chopping board
    (440, 352, 510, 464),   # potted plant
    (496, 390, 538, 464),   # bottle
    (1108, 370, 1218, 472), # bottles and tray
    (1198, 332, 1300, 470), # plant
    (1246, 428, 1324, 476), # fruit bowl
    (0, 352, 108, 522),     # left plant
    (0, 508, 46, 606),      # vase
)
OBJECT_RECTS = [
    (382, 326, 452, 460), (440, 352, 510, 464), (496, 390, 538, 464), (1108, 370, 1218, 472),
    (1198, 332, 1300, 470), (1246, 428, 1324, 476), (0, 352, 108, 522), (0, 508, 46, 606),
    (122, 418, 246, 556),
]


def object_mask():
    """Decor and the tap: traced shapes for solid items, colour (green or dark) for plant leaves."""
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    for e in [(386, 344, 452, 457), (448, 408, 495, 461), (1220, 403, 1269, 466), (1249, 436, 1323, 473),
              (0, 512, 43, 603), (1111, 446, 1217, 469)]:
        d.ellipse(e, fill=255)
    for r in [(409, 327, 429, 352), (503, 404, 534, 461), (513, 384, 524, 405),     # board handle, left bottle
              (1129, 410, 1156, 462), (1136, 392, 1149, 411),                       # white bottle
              (1158, 412, 1180, 462), (1163, 379, 1174, 413),                       # clear bottle
              (1181, 406, 1203, 462), (1186, 373, 1198, 407),                       # olive oil bottle
              (1154, 426, 1182, 463)]:                                              # candle
        d.rectangle(r, fill=255)
    d.polygon([(138, 554), (138, 470), (148, 440), (168, 424), (200, 420), (234, 428), (247, 447),
               (242, 460), (230, 450), (205, 437), (176, 439), (162, 456), (160, 488), (180, 498),
               (190, 512), (178, 522), (172, 554)], fill=255)
    traced = np.asarray(m).astype(np.float32) / 255.0

    leaves = np.zeros((H, W), np.float32)
    r, g, b = base[..., 0], base[..., 1], base[..., 2]
    mx, mn = base.max(-1), base.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    # stone sits at hue 25-40 deg; leaves are olive/green (hue > 48) or deep shadow
    hue = np.zeros_like(mx)
    rng = np.maximum(mx - mn, 1e-4)
    hr = ((g - b) / rng) % 6
    hg = (b - r) / rng + 2
    hb = (r - g) / rng + 4
    hue = np.where(mx == r, hr, np.where(mx == g, hg, hb)) * 60
    greenish = (hue > 48) & (hue < 190) & (sat > 0.07)
    dark = mx < 0.62  # leaves are much darker than the stone (v 0.23-0.44 vs 0.81+)
    for x0, y0, x1, y1 in [(430, 340, 512, 420), (1196, 330, 1296, 410), (0, 350, 110, 525)]:
        sel = (greenish | dark)[y0:y1, x0:x1]
        leaves[y0:y1, x0:x1] = sel
    li = Image.fromarray((leaves * 255).astype(np.uint8))
    li = li.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(3))
    leaves = np.asarray(li).astype(np.float32) / 255.0
    return np.clip(traced + leaves, 0, 1)


OBJECTS = object_mask()
BLOCK = np.clip(FRIDGE + HOOD + HOB + SINK + OBJECTS, 0, 1)

UPPER = polys(
    [(349, 0), (669, 0), (669, 287), (349, 287)],
    [(961, 0), (1291, 0), (1291, 289), (961, 289)],
    [(1286, 0), (1416, 0), (1416, 60), (1356, 198), (1342, 289), (1286, 289)],
)
LOWER = polys(
    [(507, 503), (1201, 503), (1213, 783), (497, 776)],              # centre run
    [(192, 723), (506, 507), (512, 773), (372, 962), (352, 1024), (194, 1024)],  # left run
    [(0, 711), (193, 723), (199, 1024), (0, 1024)],                  # left end panel
    [(1199, 503), (1323, 566), (1321, 924), (1212, 786)],            # right run
)
CABINET = np.clip(UPPER + LOWER, 0, 1)

COUNTER = polys(
    [(55, 468), (380, 454), (1314, 454), (1342, 540), (1323, 566), (1199, 506),
     (508, 506), (505, 509), (193, 725), (0, 714), (0, 480)],
)
SPLASH = polys(
    [(299, 281), (1313, 287), (1313, 462), (380, 455), (300, 455)],   # back + side wall
    (0, 262, 56, 482),                                                # wall left of window
    (56, 452, 300, 474),                                              # strip under window
    [(668, 0), (962, 0), (962, 290), (668, 290)],                     # wall above hob
)

HANDLE_RECTS = [
    (485, 193, 497, 270), (512, 193, 524, 270),          # upper left pair
    (1114, 193, 1126, 270), (1142, 193, 1154, 270),      # upper right pair
    (661, 518, 673, 595), (988, 522, 1001, 597),         # centre doors
    (775, 530, 878, 542), (775, 594, 876, 606), (775, 657, 876, 669),  # drawers
    (450, 562, 463, 642),                                # left run single
    (334, 648, 353, 755), (354, 637, 373, 738),          # left run pair
    (1251, 560, 1265, 660), (1265, 566, 1284, 666),      # right run pair
]


def handle_mask():
    """Each handle is a straight bar: find the columns (or rows) that stand out from the door on the same line."""
    m = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in HANDLE_RECTS:
        box = base[y0:y1, x0:x1]
        vertical = (y1 - y0) >= (x1 - x0)
        if vertical:
            ref = np.median(box, axis=1, keepdims=True)          # door colour per row
            dev = np.abs(box - ref).sum(-1)
            col = dev.mean(0)
            cols = np.where(col > 0.62 * col.max())[0]
            c0, c1 = cols.min(), cols.max() + 1
            row = dev[:, c0:c1].mean(1)
            rows = np.where(row > 0.35 * row.max())[0]
            m[y0 + rows.min():y0 + rows.max() + 1, x0 + c0:x0 + c1] = 1
            # mounting posts and end caps: strongly contrasting pixels near the bar
            m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], (dev > 0.55 * dev.max()).astype(np.float32))
        else:
            ref = np.median(box, axis=0, keepdims=True)          # door colour per column
            dev = np.abs(box - ref).sum(-1)
            row = dev.mean(1)
            rows = np.where(row > 0.62 * row.max())[0]
            r0, r1 = rows.min(), rows.max() + 1
            col = dev[r0:r1].mean(0)
            cols = np.where(col > 0.35 * col.max())[0]
            m[y0 + r0:y0 + r1, x0 + cols.min():x0 + cols.max() + 1] = 1
            m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], (dev > 0.55 * dev.max()).astype(np.float32))
    return m


# Measured bar outlines, unioned with the detector so every handle is fully covered.
HANDLE_BARS = [
    (485, 197, 492, 267), (512, 197, 520, 267), (1114, 198, 1122, 267), (1143, 198, 1151, 267),
    (661, 521, 669, 592), (989, 524, 997, 595),
    (778, 532, 874, 539), (778, 596, 875, 603), (778, 659, 873, 667),
    (455, 563, 463, 639), (345, 649, 352, 755), (356, 638, 364, 737),
    (1255, 564, 1262, 648), (1268, 570, 1276, 659),
]
_bars = polys(*HANDLE_BARS)
HANDLE = np.clip(handle_mask() + _bars, 0, 1) * (1 - FRIDGE)


def feather(m, r=1.2):
    im = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im).astype(np.float32) / 255.0


M = {
    "cabinet": feather(CABINET * (1 - BLOCK) * (1 - HANDLE)),
    "counter": feather(COUNTER * (1 - BLOCK) * (1 - CABINET)),
    "splash": feather(SPLASH * (1 - BLOCK) * (1 - CABINET) * (1 - COUNTER)),
    "handle": feather(HANDLE, 0.6),
}

# ---- shading ----
def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im).astype(np.float32) / 255.0


def shading(region, smooth, keep_edges, grain=0.035):
    """Base light falling on the region, normalised to ~1. keep_edges keeps door gaps but drops grain/veins."""
    low = blur(L, smooth)
    if keep_edges:
        d = L - low
        d = np.sign(d) * np.maximum(np.abs(d) - grain, 0)   # shrink small texture, keep strong edges
        sh = low + d
    else:
        sh = low
    w = region > 0.5
    ref = np.percentile(sh[w], 60)
    return sh / ref


def tiled(path, tile_px):
    sw = Image.open(path).convert("RGB")
    sw = sw.resize((tile_px, tile_px), Image.LANCZOS)
    a = np.asarray(sw).astype(np.float32) / 255.0
    reps = (H // tile_px + 2, W // tile_px + 2, 1)
    # mirror-tile to hide seams
    t = np.concatenate([a, a[:, ::-1]], axis=1)
    t = np.concatenate([t, t[::-1]], axis=0)
    return np.tile(t, (H // (2 * tile_px) + 1, W // (2 * tile_px) + 1, 1))[:H, :W]


SW = f"{S}/imgs"
TEX = {
    ("cabinet", "white"): (tiled(f"{SW}/swatch-cabinet-white.jpg", 420), 0.96),
    ("cabinet", "olive"): (tiled(f"{SW}/swatch-cabinet-olive.jpg", 420), 1.0),
    ("counter", "granite"): (tiled(f"{SW}/swatch-counter-granite.jpg", 120), 1.15),
    ("counter", "quartz"): (tiled(f"{SW}/swatch-counter-quartz.jpg", 220), 0.97),
    ("splash", "subway"): (tiled(f"{SW}/swatch-splash-subway.jpg", 100), 0.95),
    ("splash", "zellige"): (tiled(f"{SW}/swatch-splash-zellige.jpg", 112), 1.0),
}
SHADE = {
    "cabinet": shading(M["cabinet"], 10, True, grain=0.06),
    "counter": shading(M["counter"], 5, True),
    "splash": shading(M["splash"], 14, False),
    "handle": shading(M["handle"], 1, True),
}
HANDLE_RGB = {"steel": np.array([0.74, 0.75, 0.77]), "black": np.array([0.13, 0.13, 0.14])}
BASE_OPTION = {"cabinet": "oak", "counter": "marble", "splash": "slab", "handle": "brass"}


def render(sel):
    out = base.copy()
    for region in ("cabinet", "counter", "splash", "handle"):
        opt = sel[region]
        if opt == BASE_OPTION[region]:
            continue
        sh = SHADE[region][..., None]
        if region == "handle":
            col = HANDLE_RGB[opt][None, None, :] * np.clip(sh, 0.35, 1.6)
        else:
            tex, gain = TEX[(region, opt)]
            col = tex * gain * sh
        a = M[region][..., None]
        out = out * (1 - a) + np.clip(col, 0, 1) * a
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))


OPTIONS = {
    "cabinet": ["white", "olive", "oak"],
    "counter": ["granite", "quartz", "marble"],
    "splash": ["subway", "zellige", "slab"],
    "handle": ["steel", "black", "brass"],
}

if MODE == "masks":
    ov = base.copy()
    colors = {"cabinet": (1, 0, 0), "counter": (0, 0.8, 0), "splash": (0, 0.3, 1), "handle": (1, 0, 1)}
    for k, c in colors.items():
        a = M[k][..., None] * 0.55
        ov = ov * (1 - a) + np.array(c)[None, None] * a
    Image.fromarray((ov * 255).astype(np.uint8)).save(f"{S}/out/masks.jpg", quality=88)
elif MODE == "preview":
    picks = [
        dict(cabinet="white", counter="quartz", splash="subway", handle="steel"),
        dict(cabinet="olive", counter="granite", splash="zellige", handle="black"),
        dict(cabinet="white", counter="marble", splash="zellige", handle="brass"),
        dict(cabinet="oak", counter="granite", splash="subway", handle="black"),
    ]
    tiles = [render(p).resize((768, 512)) for p in picks]
    sheet = Image.new("RGB", (1536, 1024))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 2) * 768, (i // 2) * 512))
    sheet.save(f"{S}/out/preview.jpg", quality=88)
elif MODE == "all":
    import os
    os.makedirs(OUTDIR, exist_ok=True)
    n = 0
    for combo in itertools.product(*OPTIONS.values()):
        sel = dict(zip(OPTIONS.keys(), combo))
        name = "-".join(combo) + ".webp"
        render(sel).save(f"{OUTDIR}/{name}", "WEBP", quality=82, method=6)
        n += 1
    print("wrote", n, "images to", OUTDIR)
