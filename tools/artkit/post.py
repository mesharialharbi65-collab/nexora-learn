"""Turn raw Godot renders into the game's sprite slots: 3x world size, anchored the way art.js draws them."""
import glob, json, os, sys
from PIL import Image

RAW = '/home/claude/gd/raw/'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/gd/final/'
os.makedirs(OUT, exist_ok=True)
SIZES = dict(plot=(100, 74), market=(250, 125), mine=(180, 120), scale=(90, 72), sawbench=(140, 90), barn=(230, 190),
             coop=(96, 86), windmill=(80, 175), crate=(40, 34), well=(84, 98), palm=(150, 160), bush=(60, 40), rock=(36, 20),
             pot=(40, 56), villager_0=(44, 80), villager_1=(44, 80), villager_2=(44, 80), scale_beam=(150, 50),
             windmill_sails=(130, 130), saw_blade=(90, 26), chicken=(30, 32), chicken_blink=(30, 32), chicken_peck=(30, 32))
FILES = dict(barn='farmhouse', plot='bed', windmill='windmill_body', scale='scale_base', villager_0='villager_umsaad',
             villager_1='villager_abufahad', villager_2='villager_noura')
CENTRE = {'windmill_sails', 'saw_blade'}
PIVOT_UP = {'windmill': 118.0, 'scale': 66.0}   # where art.js attaches the sails / the beam
X = 3          # export px per world unit
meta = {}
for f in sorted(glob.glob(RAW + 'meta_*.json'), key=os.path.getmtime):
    meta.update(json.load(open(f)))
report = {}
for k, (sw, sh) in SIZES.items():
    m = meta[k]; im = Image.open(RAW + k + '.png').convert('RGBA')
    d = m['ppm'] / 10 / X                     # raw px per export px
    im = im.resize((round(im.width / d), round(im.height / d)), Image.LANCZOS)
    ox, oy, px, py = m['ox'] / d, m['oy'] / d, m['pvx'] / d, m['pvy'] / d
    W, H = sw * X, sh * X
    bb = im.getbbox()
    if k == 'plot':                           # fills its rect (top-left anchored)
        out = im.crop(bb).resize((W, H), Image.LANCZOS)
    else:
        if k in CENTRE: ax, ay, cy = W / 2, H / 2, (bb[1] + bb[3]) / 2; refx, refy = ox, oy
        elif k == 'scale_beam': ax, ay = W / 2, H / 2 - 14 * X; refx, refy = ox, oy
        else: ax, ay = W / 2, H; refx, refy = ox, bb[3]     # base: horizontal origin, vertical = lowest pixel
        # shrink about the anchor if the art would spill out of the slot box
        l, t, r, b = bb
        s = min(1.0, ax / max(1e-6, refx - l), (W - ax) / max(1e-6, r - refx), ay / max(1e-6, refy - t), (H - ay) / max(1e-6, b - refy) if b > refy else 1.0)
        if k in PIVOT_UP and 'pvy' in m: s = min(s, PIVOT_UP[k] * X / (refy - py))
        if s < 1.0:
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            refx, refy, px, py = refx * s, refy * s, px * s, py * s
        out = Image.new('RGBA', (W, H)); out.alpha_composite(im, (round(ax - refx), round(ay - refy)))
        report[k] = dict(shrink=round(s, 3), pivot_up_wu=round((ay - (py + ay - refy)) / X, 1) if 'pvy' in m else None,
                         pivot_dx_wu=round((px - refx) / X, 1))
    name = FILES.get(k, k)
    out.save(OUT + name + '.webp', 'WEBP', quality=90, method=6)
    report.setdefault(k, {})['file'] = name + '.webp'
# island ground: 2x of GROUND_RECT (1140x640)
isl = Image.open(RAW + 'island.png').convert('RGBA')
isl = isl.resize((2280, 1280), Image.LANCZOS)
isl.save(OUT + 'island.webp', 'WEBP', quality=88, method=6)
print(json.dumps(report, indent=0))
