"""درس ومرح — بكسل آرت لأهل الديرة والحيوانات: ٤ لقطات مشي (قدّام/ورا) + تلويح، وحيوانات من الجنب.
python3 pix.py <out dir>  → people.png, animals.png, pix.json (frames, sizes, anchors)"""
import sys, os, json, math
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pix/out'
os.makedirs(OUT, exist_ok=True)

def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mul(c, k): return tuple(max(0, min(255, round(v * k))) for v in c)
def mix(a, b, k): return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))

class Cv:
    def __init__(s, w, h): s.w, s.h, s.p = w, h, {}
    def put(s, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < s.w and 0 <= y < s.h and c is not None: s.p[(x, y)] = c
    def get(s, x, y): return s.p.get((x, y))
    def ell(s, cx, cy, rx, ry, col, shade=True, cut=None):
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2
                if d <= 1 and not (cut and cut(x, y)):
                    s.put(x, y, lit(col, (x + .5 - cx) / rx, (y + .5 - cy) / ry) if shade else col)
    def poly_rows(s, rows, col, shade=True, cut=None):    # rows: {y: (x0, x1)} inclusive
        for y, (x0, x1) in rows.items():
            for x in range(int(x0), int(x1) + 1):
                if cut and cut(x, y): continue
                u = (x - (x0 + x1) / 2) / max(1, (x1 - x0) / 2)
                s.put(x, y, lit(col, u, 0) if shade else col)
    def outline(s, k=0.42):
        add = {}
        for (x, y), c in s.p.items():
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q not in s.p and 0 <= q[0] < s.w and 0 <= q[1] < s.h:
                    o = mul(c, k); o = mix(o, (40, 22, 10), .35)
                    if q not in add or sum(o) < sum(add[q]): add[q] = o
        s.p.update(add)
    def img(s):
        im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        for (x, y), c in s.p.items(): im.putpixel((x, y), (*c, 255))
        return im

def lit(c, u, v):     # light from the upper left: u, v in -1..1
    k = 1.0 + (-0.16 * u if u < 0 else -0.24 * u) - 0.10 * max(0, v)
    if u < -0.55 and v < 0.3: k += 0.06
    return mul(c, k)

SKIN = {'l': hx('#F2CDA6'), 'm': hx('#DDA77A'), 'd': hx('#B67E57')}
# ---------------------------------------------------------------- people
P = [
 dict(id='manahel', n='مناهل', kind='woman', skin='m', robe='#2B2730', trim='#D9A83A', head=('hijab', '#8E2F45')),
 dict(id='mashari', n='مشاري', kind='man', skin='m', robe='#F4F1E8', head=('shemagh', '#C8302E'), beard=True),
 dict(id='sara', n='ساره', kind='girl', skin='l', robe='#F27BA6', dots='#FFFFFF', head=('hair', '#4A2A17', 'pony', '#FFD23F'), shoe='#E2457A'),
 dict(id='aljohara', n='الجوهره', kind='woman', skin='l', robe='#1F2A44', trim='#3FB7B0', head=('hijab', '#9C8BD8')),
 dict(id='athari', n='عذاري', kind='teen', skin='m', robe='#2E2A33', trim='#E77FA0', head=('hijab', '#F2A7C0')),
 dict(id='noura', n='نوره', kind='girl', skin='m', robe='#3D7DD8', collar='#FFFFFF', head=('hijab', '#CFE3FF'), shoe='#2B3E66'),
 dict(id='rawan', n='روان', kind='girl', skin='l', robe='#FFCF3F', dots='#F2668B', head=('hair', '#1E1412', 'braids', '#E0353D'), shoe='#B85C1E'),
 dict(id='reem', n='ريم', kind='woman', skin='d', robe='#28262B', trim='#C9CED6', head=('hijab', '#D9C2A0')),
 dict(id='dana', n='دانا', kind='girl', skin='l', robe='#9B6BD8', dots='#FFE07A', head=('hair', '#6B3A1E', 'loose', '#FF7EB6'), shoe='#5B3A9A'),
 dict(id='fares', n='فارس', kind='boy', skin='m', robe='#F6F4EE', head=('kufi', '#FFFFFF')),
 dict(id='retaj', n='رتاج', kind='teen', skin='l', robe='#4A4038', trim='#69B85A', head=('hijab', '#6FBF73')),
 dict(id='jood', n='جود', kind='girl', skin='d', robe='#6FD3B8', dots='#FFFFFF', head=('hijab', '#FFB38A'), shoe='#2F8F7A'),
 dict(id='jouri', n='جوري', kind='girl', skin='m', robe='#E5484D', dots='#FFD1DC', head=('hair', '#1E1412', 'buns', '#FFFFFF'), shoe='#8E1E2A'),
 dict(id='saud', n='سعود', kind='man', skin='d', robe='#D8C7A8', head=('ghutra', '#FFFFFF'), mustache=True),
]
FW, FH = 32, 48

def thick(cv, pts, w, col, inner=None):
    """a limb along pts, w pixels wide, shaded; inner = colour of the line that separates it from the body"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(n + 1):
            t = i / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
            for k in range(w):
                u = (k - (w - 1) / 2) / max(1, (w - 1) / 2)
                cv.put(x + k - (w - 1) / 2, y, lit(col, u, 0))
            if inner is not None: cv.put(x + inner[0], y, inner[1])

def person(s, view, f, wave=False):
    """view: 'f' front (walking toward the camera) or 'b' back · f: frame 0..3"""
    cv = Cv(FW, FH)
    kid = s['kind'] in ('girl', 'boy'); teen = s['kind'] == 'teen'
    girl = s['kind'] == 'girl'
    dy = 6 if kid else (2 if teen else 0)
    bob = -1 if f in (1, 3) else 0
    Y = lambda y: y + dy + bob
    skin = SKIN[s['skin']]; robe = hx(s['robe'])
    long = not girl
    hem = (37 if s['kind'] == 'boy' else 31) if kid else (41 if teen else 43)
    sh = 4.6 if kid else 5.4                     # half shoulder width
    step = [(1, -1), (0, 0), (-1, 1), (0, 0)][f]
    shoe = hx(s.get('shoe', '#3B2A20' if s['kind'] in ('man', 'boy') else '#1E1A22'))
    # legs (girls) and shoes
    for i, lx in enumerate((13, 18)):
        lift = step[i]
        fy = 44 + (1 if lift > 0 else 0) - (1 if lift < 0 else 0)
        if girl:
            for y in range(Y(hem), fy):
                cv.put(lx, y, hx('#FBF8F2')); cv.put(lx + 1, y, hx('#E6E0D6'))
            for y in range(fy - 3, fy): cv.put(lx, y, mul(skin, 1.0)) if False else None
        for xx in range(-1, 3):
            cv.put(lx + xx + (1 if i else 0) * 0, fy, mul(shoe, 1.18)); cv.put(lx + xx, fy + 1, mul(shoe, .82))
    # body: shoulders round, robe flares; girls: fitted top + skirt
    rows = {}
    top = Y(19)
    for y in range(top, Y(hem) + 1):
        t = (y - top) / max(1, Y(hem) - top)
        if girl:
            waist = Y(26)
            half = sh if y <= waist else sh - .3 + (y - waist) / max(1, Y(hem) - waist) * 4.2
        else:
            half = sh + t * (2.6 if kid else 3.0)
        if y == top: half -= 1.5
        if y == top + 1: half -= .5
        sway = [.6, 0, -.6, 0][f] * max(0, t - .4)
        rows[y] = (16 - half + sway, 15 + half + sway)
    cv.poly_rows(rows, robe)
    rim = mul(robe, 1.12)
    for y, (x0, x1) in rows.items():
        if y > top + 1: cv.put(x0, y, rim)
    for y in range(Y(26), Y(hem) - 1):                     # cloth folds
        for fx, ph in ((13.5, 0), (18.5, 3)):
            if (y + f + ph) % 6 < 4: cv.put(fx + (y - Y(26)) * (-.12 if fx < 16 else .12), y, mul(robe, .8))
    x0, x1 = rows[Y(hem)]
    for x in range(int(x0), int(x1) + 1): cv.put(x, Y(hem), mul(robe, .74))
    if girl:
        for x in range(int(rows[Y(26)][0]), int(rows[Y(26)][1]) + 1): cv.put(x, Y(26), mul(robe, .7))     # waist seam
        sash = hx(s.get('dots', '#FFFFFF'))
        for x in range(int(rows[Y(27)][0]), int(rows[Y(27)][1]) + 1): cv.put(x, Y(27), mix(robe, sash, .55))
        if view == 'b': cv.ell(16, Y(27), 2.2, 1.3, sash)                                            # bow at the back
    if s.get('dots'):
        dc = hx(s['dots'])
        for y in range(Y(29 if girl else 24), Y(hem) - 1, 3):
            r0, r1 = rows[y]
            for x in range(int(r0) + 2 + (y // 3) % 2 * 2, int(r1) - 1, 4): cv.put(x, y, dc)
    if view == 'f':
        if s.get('trim'):
            tc = hx(s['trim'])
            for y in range(Y(21), Y(hem) + 1): cv.put(15, y, tc); cv.put(16, y, mul(tc, .78))
            for y in range(Y(30), Y(hem), 3): cv.put(14, y, mul(tc, .9)); cv.put(17, y + 1, mul(tc, .9))     # embroidery
            for x in range(int(x0) + 1, int(x1), 2): cv.put(x, Y(hem) - 1, tc)
        if s['kind'] in ('man', 'boy'):
            for y in range(Y(20), Y(28)): cv.put(16, y, mul(robe, .82))
            for y in (Y(22), Y(25)): cv.put(16, y, hx('#C9A227'))
            for x in (14, 15, 17, 18): cv.put(x, Y(19), mul(robe, .86))                                      # collar
            if s['kind'] == 'man': cv.put(19, Y(23), hx('#2F4A8A')); cv.put(19, Y(22), hx('#E6E6E6')); cv.put(18, Y(24), mul(robe, .8)); cv.put(20, Y(24), mul(robe, .8)); cv.put(19, Y(25), mul(robe, .8))
        if s.get('collar'):
            cc = hx(s['collar'])
            for x in range(12, 20): cv.put(x, Y(20), cc)
            for x in (13, 14, 17, 18): cv.put(x, Y(21), cc)
    # arms
    sw = [2, 0, -2, 0][f]
    sleeve = mul(robe, .93); line = mul(robe, .6)
    cuff = hx(s['trim']) if s.get('trim') else mul(robe, .85)
    for side in (-1, 1):
        a = sw * side
        if wave and side == 1:
            pts = [(16 + sh + .5, Y(20)), (16 + sh + 2.5, Y(17)), (16 + sh + 3.5, Y(13))]
            thick(cv, pts, 3, sleeve if not girl else skin)
            cv.ell(16 + sh + 3.6, Y(11), 1.8, 1.9, skin)
            for k in range(3): cv.put(16 + sh + 2.6 + k, Y(9.5), mul(skin, .85))
            continue
        sx = 16 + side * (sh + .3) - (0 if side < 0 else 1)
        hxp = 16 + side * (sh + 2.2) - (0 if side < 0 else 1) - a * .45
        hy = Y(31) + (1 if a > 0 else 0) - (1 if a < 0 else 0) - (4 if kid else 0)
        mid = (sx + (hxp - sx) * .6, Y(20) + (hy - Y(20)) * .55)
        if girl:
            thick(cv, [(sx, Y(20)), (sx + side * .8, Y(23))], 3, sleeve)          # puff sleeve
            thick(cv, [(sx + side * .8, Y(24)), (hxp, hy - 1)], 2, skin)
        else:
            thick(cv, [(sx, Y(20)), mid, (hxp, hy - 1)], 3, sleeve, inner=(-side * 1.5, line))
            cv.put(hxp - 1, hy - 1, cuff); cv.put(hxp, hy - 1, cuff); cv.put(hxp + 1, hy - 1, cuff)
        cv.ell(hxp, hy + .6, 1.4, 1.3, skin)
    # head
    hcx, hcy = 16, Y(11)
    kind, *hp = s['head']
    face = None
    if kind in ('shemagh', 'ghutra'):
        cloth = hx('#F7F5F0'); red = hx(hp[0]) if kind == 'shemagh' else None
        rows = {}
        for y in range(hcy - 8, Y(24 if view == 'b' else 22)):
            if y < hcy + 1: half = 6.6 + max(0, (y - (hcy - 8))) * .12
            else: half = 7.6 + (y - hcy - 1) * .45
            if view == 'b' and y > Y(19): half = max(1, half - (y - Y(19)) * 2.2)     # pointed end down the back
            rows[y] = (hcx - half, hcx + half - 1)
        for y, (x0, x1) in rows.items():
            for x in range(int(x0), int(x1) + 1):
                if view == 'f' and y > hcy - 5 and ((x + .5 - hcx) / 5.4) ** 2 + ((y + .5 - (hcy + 1.5)) / 6.2) ** 2 <= 1: continue
                u = (x - (x0 + x1) / 2) / max(1, (x1 - x0) / 2)
                c = cloth
                if red and ((x // 2 + y // 2) % 2 == 0): c = red if (x + y) % 2 else mul(red, .88)
                if y > hcy and (x - int(x0)) % 4 == 0: c = mul(c, .9)                      # drape folds
                cv.put(x, y, lit(c, u, (y - hcy) / 14))
        for x in range(hcx - 7, hcx + 7):                                                    # iqal
            cv.put(x, hcy - 6, hx('#1C1A1D') if x % 4 else hx('#4A464E')); cv.put(x, hcy - 5, hx('#2E2B31'))
        if view == 'b':
            for yy in range(hcy - 5, hcy - 1): cv.put(hcx - 1, yy, hx('#1C1A1D')); cv.put(hcx, yy, hx('#2E2B31'))
        face = (5.4, 6.2, 1.5)
    if kind == 'hijab':
        col = hx(hp[0])
        cv.ell(hcx, hcy, 8.4, 8.6, col)
        rows = {y: (hcx - 7.4 - (y - hcy - 5) * .55, hcx + 6.4 + (y - hcy - 5) * .55) for y in range(hcy + 5, Y(23))}
        cv.poly_rows(rows, col)
        for x in range(hcx - 5, hcx + 3, 2): cv.put(x, hcy - 6, mul(col, 1.18))
        for y in range(hcy + 6, Y(22), 2): cv.put(hcx + 5 + (y - hcy) * .3, y, mul(col, .82))   # fold
        if view == 'f':
            cv.put(hcx + 6, hcy + 5, hx('#E8C15A'))                                            # pin
        face = (5.7, 6.3, 1.0)
    if kind == 'hair':
        hc = hx(hp[0]); style = hp[1]; acc = hx(hp[2])
        cv.ell(hcx, hcy - .5, 7.8, 8, hc)
        for x in range(hcx - 6, hcx + 5, 3): cv.put(x, hcy - 6, mul(hc, 1.35))                  # shine
        if style == 'pony':
            for i in range(10): cv.ell(hcx + (6.5 if view == 'f' else 0) + math.sin(i * .5 + f) * .5, hcy - 3 + i * 1.3, 2.2 - i * .1, 1.6, mul(hc, .95))
            cv.ell(hcx + 5, hcy - 6.5, 1.9, 1.4, acc); cv.ell(hcx + 8, hcy - 6.5, 1.9, 1.4, acc); cv.put(hcx + 6.5, hcy - 6.5, mul(acc, .7))
        if style == 'braids':
            for sx in (-7.5, 6.5):
                for i in range(7): cv.ell(hcx + sx + .5, hcy + 2 + i * 1.9, 1.7, 1.2, mul(hc, 1.15 if i % 2 else .85))
                cv.ell(hcx + sx + .5, hcy + 15.5, 1.8, 1.2, acc)
        if style == 'loose':
            for y in range(hcy, hcy + 12):
                for x in list(range(hcx - 8, hcx - 5)) + list(range(hcx + 5, hcx + 8)): cv.put(x, y, lit(hc, (x - hcx) / 8, .2))
            for x in range(hcx - 7, hcx + 7): cv.put(x, hcy - 5, acc)
            cv.put(hcx - 7, hcy - 4, acc); cv.put(hcx + 6, hcy - 4, acc)
        if style == 'buns':
            for sx in (-6, 6): cv.ell(hcx + sx, hcy - 7, 3, 2.8, hc); cv.put(hcx + sx - .5, hcy - 9, mul(hc, 1.35)); cv.put(hcx + sx, hcy - 4.5, acc); cv.put(hcx + sx + 1, hcy - 4.5, acc)
        face = (6.0, 6.3, 1.5)
    if kind == 'kufi':
        cv.ell(hcx, hcy + .5, 7.2, 7.6, hx('#2B1B12'))
        for y in range(hcy - 8, hcy - 2):
            for x in range(hcx - 7, hcx + 8):
                if ((x + .5 - hcx) / 7.2) ** 2 + ((y + .5 - (hcy - 2.5)) / 5.6) ** 2 <= 1:
                    c = hx(hp[0]); c = mul(c, .86) if (x + y) % 3 == 0 else c
                    cv.put(x, y, lit(c, (x - hcx) / 7, 0))
        face = (6.0, 6.2, 1.8)
    if view == 'f':
        rx, ry, off = face
        fcx, fcy = hcx, hcy + off
        cv.ell(fcx, fcy, rx, ry, skin)
        if kind in ('hair', 'kufi'):
            hc = hx(s['head'][1]) if kind == 'hair' else hx('#2B1B12')
            for x in range(int(fcx - rx), int(fcx + rx) + 1):
                for y in range(int(fcy - ry), int(fcy - ry) + 3 + (1 if x % 3 == 0 else 0)):
                    if ((x + .5 - fcx) / rx) ** 2 + ((y + .5 - fcy) / ry) ** 2 <= 1.05: cv.put(x, y, lit(hc, (x - fcx) / 6, -.5))
        ey = int(fcy) - 1
        for ex in (fcx - 3, fcx + 2):
            cv.put(ex, ey, hx('#2A1A12')); cv.put(ex + 1, ey, hx('#2A1A12')); cv.put(ex, ey + 1, hx('#3B2618')); cv.put(ex + 1, ey + 1, hx('#2A1A12'))
            cv.put(ex, ey, hx('#FFFFFF'))
            cv.put(ex, ey - 2, mul(skin, .6)); cv.put(ex + 1, ey - 2, mul(skin, .6))
            if s['kind'] in ('woman', 'teen', 'girl'): cv.put(ex + (1 if ex > fcx else 0), ey - 1, hx('#2A1A12'))     # lashes
        cv.put(fcx - 4, ey + 3, mix(skin, hx('#F07A86'), .5)); cv.put(fcx + 4, ey + 3, mix(skin, hx('#F07A86'), .5))
        cv.put(fcx, ey + 2, mul(skin, .8)); cv.put(fcx, ey + 3, mul(skin, .88))
        for mx in (fcx - 1, fcx, fcx + 1): cv.put(mx, ey + 5, hx('#A9443A'))
        cv.put(fcx - 2, ey + 4, hx('#A9443A')); cv.put(fcx + 2, ey + 4, hx('#A9443A')); cv.put(fcx, ey + 6, mix(skin, hx('#F07A86'), .35))
        if s.get('beard'):
            bc = hx('#2B1B12')
            for x in range(int(fcx - 5), int(fcx + 6)):
                for y in range(ey + 3, ey + 9):
                    if ((x + .5 - fcx) / 5.2) ** 2 + ((y + .5 - (ey + 3)) / 5.4) ** 2 <= 1 and not (ey + 4 <= y <= ey + 5 and abs(x - fcx) <= 1): cv.put(x, y, bc)
        if s.get('mustache'):
            for mx in range(int(fcx - 2), int(fcx + 3)): cv.put(mx, ey + 4, hx('#3A2416'))
    cv.outline()
    return cv.img()

# ---------------------------------------------------------------- animals (side view, facing right)
def animal(kind, f):
    leg = [(-1, 1), (0, 0), (1, -1), (0, 0)][f]; bob = -1 if f in (1, 3) else 0
    if kind == 'cat':
        cv = Cv(30, 22); org = hx('#F09A3E'); wh = hx('#FFF2DF')
        cv.ell(14, 12 + bob, 8, 4.6, org)
        for i, (lx, l) in enumerate(((8, leg[0]), (11, leg[1]), (17, leg[1]), (20, leg[0]))):
            for y in range(15 + bob, 20): cv.put(lx + (l if y > 17 else 0), y, mul(org, .9 if i in (1, 2) else 1))
            cv.put(lx + l, 20, wh)
        for i in range(8): cv.ell(5 - i * .3, 10 + bob - i * 1.1 + (math.sin(i * .7 + f) * .6), 1.3, 1.3, org)   # tail
        cv.ell(23, 8 + bob, 4.6, 4.2, org)
        for ex in (20, 25): cv.put(ex, 3 + bob, org); cv.put(ex, 4 + bob, org); cv.put(ex + (1 if ex == 20 else -1), 4 + bob, mul(hx('#F2A7B5'), 1))
        cv.ell(24.5, 10 + bob, 2.4, 1.6, wh)
        for sx in range(10, 19, 3): cv.put(sx, 8 + bob, mul(org, .72)); cv.put(sx, 9 + bob, mul(org, .72))
        cv.put(24, 7 + bob, hx('#2C2418')); cv.put(25, 7 + bob, hx('#7BC96F')); cv.put(26, 10 + bob, hx('#E8728A'))
    elif kind == 'rabbit':
        cv = Cv(26, 26); w = hx('#F4F0EA'); g = hx('#C9C0B6')
        hop = [0, -3, -4, -1][f]
        cv.ell(11, 17 + hop, 7, 5.2, w)
        cv.ell(4, 16 + hop, 2.2, 2.2, hx('#FFFFFF'))
        cv.ell(17, 12 + hop, 4.2, 3.8, w)
        for ex, sh in ((15, 0), (18, 1)):
            for y in range(0, 9): cv.put(ex + sh * (y // 4), 1 + y + hop, w if y else w); cv.put(ex + 1 + sh * (y // 4), 1 + y + hop, hx('#F2B8C6') if 1 < y < 8 else w)
        cv.put(19, 11 + hop, hx('#2C2418')); cv.put(21, 13 + hop, hx('#E8728A'))
        cv.ell(15, 22 + hop * .5, 3, 1.4, g); cv.ell(8, 22 + hop * .3, 3, 1.4, g)
    elif kind in ('goat', 'sheep'):
        cv = Cv(34, 30)
        legc = hx('#3A2E26') if kind == 'sheep' else hx('#EFE7DA')
        for i, (lx, l) in enumerate(((9, leg[0]), (12, leg[1]), (21, leg[1]), (24, leg[0]))):
            for y in range(19 + bob, 27): cv.put(lx + (l if y > 22 else 0), y, mul(legc, .85 if i in (1, 2) else 1)); cv.put(lx + 1 + (l if y > 22 else 0), y, mul(legc, .7))
            cv.put(lx + l, 27, hx('#2A2220')); cv.put(lx + l + 1, 27, hx('#2A2220'))
        if kind == 'sheep':
            wool = hx('#F7F3EA')
            for (cx, cy, r) in ((10, 14, 5), (16, 12, 6), (22, 14, 5), (13, 18, 5), (20, 18, 5), (7, 17, 4), (25, 17, 4)): cv.ell(cx, cy + bob, r, r * .9, wool)
            for (cx, cy) in ((12, 11), (18, 10), (23, 14), (9, 15), (16, 17)): cv.put(cx, cy + bob, mul(wool, .82)); cv.put(cx + 1, cy + bob, mul(wool, .9))
            cv.ell(28.5, 13 + bob, 3.4, 3.8, hx('#2F2622')); cv.put(29, 12 + bob, hx('#FFFFFF')); cv.put(30, 12 + bob, hx('#0E0A08')); cv.ell(26.5, 10 + bob, 2, 1.2, hx('#2F2622'))
        else:
            body = hx('#F4EEE4'); patch = hx('#8A5A3A')
            cv.ell(16, 15 + bob, 10, 5.5, body)
            cv.ell(12, 14 + bob, 4, 3.2, patch); cv.ell(20, 17 + bob, 3, 2, patch)
            for i in range(7): cv.ell(24 + i * .75, 13 - i * .9 + bob, 2.4, 2.2, body)
            cv.ell(29, 7 + bob, 3.4, 2.8, body); cv.ell(31.5, 8.5 + bob, 1.6, 1.4, hx('#E8D5C2'))
            for i in range(4): cv.put(27 - i * .7, 4 - i * .8 + bob, hx('#B9A27A')); cv.put(28 - i * .7, 4 - i * .8 + bob, hx('#9C845E'))
            cv.put(30, 6 + bob, hx('#2C2418')); cv.put(26, 6 + bob, mul(body, .8)); cv.put(25, 7 + bob, mul(body, .8))
            for y in range(10, 13): cv.put(30, y + bob, hx('#D8CBB8'))
            for i in range(3): cv.put(6 - i, 10 + bob - i, body)
    elif kind in ('hen', 'hen_peck'):
        cv = Cv(22, 22); w = hx('#FBF7EE'); peck = kind == 'hen_peck'
        cv.ell(10, 13 + bob, 6.4, 5, w)
        for i in range(4): cv.ell(4 - i * .4, 9 + bob - i * 1.2, 1.6, 1.4, mul(w, .95))   # tail feathers
        cv.ell(9, 13 + bob, 3.6, 2.4, mul(w, .88))                                      # wing
        hxp, hyp = (16, 9 + bob) if not peck else (17, 15)
        cv.ell(hxp, hyp, 3, 2.9, w)
        cv.put(hxp - 1, hyp - 3, hx('#E5383B')); cv.put(hxp, hyp - 3, hx('#E5383B')); cv.put(hxp + 1, hyp - 4, hx('#E5383B')); cv.put(hxp, hyp - 4, hx('#E5383B'))
        cv.put(hxp + 3, hyp, hx('#F2A93B')); cv.put(hxp + 4, hyp, hx('#F2A93B')); cv.put(hxp + 3, hyp + 1, hx('#E08E1E'))
        cv.put(hxp + 2, hyp + 2, hx('#E5383B')); cv.put(hxp + 1, hyp - 1, hx('#1A1410'))
        for i, (lx, l) in enumerate(((9, leg[0]), (12, leg[1]))):
            for y in range(18 + bob, 21): cv.put(lx + (l if y == 20 else 0), y, hx('#E8A33A'))
            cv.put(lx + l + 1, 20, hx('#E8A33A'))
    elif kind == 'camel':
        cv = Cv(60, 50); c = hx('#D9AE73'); d = mul(c, .82)
        for i, (lx, l) in enumerate(((16, leg[0]), (20, leg[1]), (36, leg[1]), (40, leg[0]))):
            for y in range(27 + bob, 46):
                k = (y - 27) / 19; x = lx + (l * 2 * k if k > .4 else 0)
                cv.put(x, y, mul(c, .86 if i in (1, 2) else 1)); cv.put(x + 1, y, mul(c, .75 if i in (1, 2) else .9))
                if 33 < y < 36: cv.put(x, y, mul(c, .7)); cv.put(x + 1, y, mul(c, .65))
            cv.ell(lx + l * 2 + .5, 46.5, 2, 1, hx('#8A6A44'))
        cv.ell(28, 23 + bob, 16, 8, c)
        cv.ell(27, 15 + bob, 7, 6, c)                       # hump
        cv.ell(24, 18 + bob, 5, 2.5, hx('#C23B3B')); cv.ell(30, 18 + bob, 5, 2.5, hx('#C23B3B'))   # saddle blanket
        for x in range(20, 36, 2): cv.put(x, 20 + bob, hx('#F2C14E'))
        for i in range(12):
            t = i / 11; x = 42 + t * 9; y = 21 - t * 13 + math.sin(t * 3) * 1.5
            cv.ell(x, y + bob, 2.8 - t * .6, 2.6, c)
        cv.ell(53, 7 + bob, 4.2, 3.2, c); cv.ell(56.5, 8.5 + bob, 1.8, 1.6, d)
        cv.put(53, 5 + bob, hx('#2C2418')); cv.put(51, 4 + bob, d); cv.put(50, 3 + bob, d)
        for i in range(4): cv.put(13 - i * .2, 22 + i * 2 + bob, d)
    cv.outline()
    return cv.img()

# ---------------------------------------------------------------- sheets
people = Image.new('RGBA', (FW * 9, FH * len(P)), (0, 0, 0, 0))
for r, s in enumerate(P):
    for f in range(4):
        people.alpha_composite(person(s, 'f', f), (f * FW, r * FH))
        people.alpha_composite(person(s, 'b', f), ((4 + f) * FW, r * FH))
    people.alpha_composite(person(s, 'f', 1, wave=True), (8 * FW, r * FH))
people.save(os.path.join(OUT, 'people.png'))
AN = [('cat', 30, 22), ('rabbit', 26, 26), ('goat', 34, 30), ('sheep', 34, 30), ('hen', 22, 22), ('hen_peck', 22, 22), ('camel', 60, 50)]
aw = max(w for _, w, _ in AN) * 4; ah = sum(h for _, _, h in AN)
animals = Image.new('RGBA', (aw, ah), (0, 0, 0, 0)); meta = {'fw': FW, 'fh': FH, 'people': [{'id': s['id'], 'n': s['n'], 'kid': s['kind'] in ('girl', 'boy'), 'row': i} for i, s in enumerate(P)], 'animals': {}}
y = 0
for k, w, h in AN:
    for f in range(4): animals.alpha_composite(animal(k, f), (f * w, y))
    meta['animals'][k] = {'y': y, 'w': w, 'h': h}; y += h
animals.save(os.path.join(OUT, 'animals.png'))
json.dump(meta, open(os.path.join(OUT, 'pix.json'), 'w'), ensure_ascii=False)
# preview at 5×
pv = people.resize((people.width * 4, people.height * 4), Image.NEAREST); bg = Image.new('RGBA', pv.size, (120, 170, 90, 255)); bg.alpha_composite(pv); bg.save(os.path.join(OUT, 'people_x4.png'))
av = animals.resize((animals.width * 5, animals.height * 5), Image.NEAREST); bg = Image.new('RGBA', av.size, (120, 170, 90, 255)); bg.alpha_composite(av); bg.save(os.path.join(OUT, 'animals_x5.png'))
print('ok', people.size, animals.size)
