"""Colour grade toward the Hay Day reference stats (green hue ~82°, sat ~0.8, value ~0.65, contrast ~0.18)."""
import sys, numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
hsv = np.asarray(im.convert('HSV')).astype(np.float32) / 255.0
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
g = (h > 0.17) & (h < 0.42) & (s > 0.2)
target = 82 / 360
h = np.where(g, h + (target - h) * 0.6, h)
s = np.clip(s * 1.28 + 0.02, 0, 1)
v = np.clip(v, 0, 1)
v = 0.5 + (v - 0.5) * 1.18                      # contrast
v = np.clip(v * 0.93, 0, 1)
out = Image.fromarray((np.stack([h % 1.0, s, v], -1) * 255).astype(np.uint8), 'HSV').convert('RGB')
out.save(sys.argv[2])
a = np.asarray(out).astype(float) / 255; ho = np.asarray(out.convert('HSV')).astype(float) / 255
gg = (ho[..., 0] > 0.17) & (ho[..., 0] < 0.40) & (ho[..., 1] > 0.3)
print('lum_sd', round(float((a @ [.2126, .7152, .0722]).std()), 3), 'green hue', round(float(ho[..., 0][gg].mean() * 360), 1),
      'sat', round(float(ho[..., 1][gg].mean()), 3), 'val', round(float(ho[..., 2][gg].mean()), 3))
