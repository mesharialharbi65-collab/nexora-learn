import json, re
def load(p='/home/claude/slice/iso-layout.js'):
    s = open(p).read(); s = s[s.index('{'):s.rindex('}') + 1]
    s = '\n'.join(l for l in s.split('\n') if not l.strip().startswith('//'))
    return json.loads(s)
L = load()
OX, OY = L['origin']
def S(gx, gy, h=0): return (OX + 7.0711 * (gx + gy), OY + 3.5355 * (gx - gy) - 8.6603 * h)
def plots():
    f = L['field']; return [(f['x'] + c * f['step'], f['y'] - r * f['step']) for r in range(2) for c in range(4)]
