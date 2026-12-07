"""Studio-style retouch limited to crop, exposure/colour balance, contrast, sharpening and web export."""
import sys, json
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
SRC = sys.argv[2] if len(sys.argv) > 2 else 'uploads'  # folder with the original screenshots (<id>-image.png)
OUT = sys.argv[1]
# id, source, side crop fraction (Instagram carousel arrows)
ITEMS = [
 ('frame-l-a','9d6754a9',0), ('frame-l-b','6b257ec2',0), ('board-l','2440ee8c',0), ('primed-l','94eaaf1f',0),
 ('veneer-l','275d17c1',0), ('counter-install','43d249b1',0), ('board-linear','f68e2547',0),
 ('u-golf-wide','56fa66db',0), ('u-golf-front','e4a698e9',0.035), ('u-golf-sink','ddb5a463',0.035),
 ('grill-detail','c858177a',0.045), ('kamado-side','cb69b4f7',0.045), ('kamado-linear','d0bcc89f',0.04),
 ('pergola-canal','0d4637f7',0),
]
meta = {}
for pid, src, side in ITEMS:
    im = Image.open(f'{SRC}/{src}-image.png').convert('RGB')
    w, h = im.size
    if side:
        dx = int(w * side); im = im.crop((dx, 0, w - dx, h))
    # Exposure / levels: clip 0.3% at each end, keep colours natural.
    im = ImageOps.autocontrast(im, cutoff=0.3, preserve_tone=True)
    im = im.point([round(255 * (v / 255) ** 0.93) for v in range(256)] * 3)  # lift shadows slightly
    im = ImageEnhance.Contrast(im).enhance(1.07)
    im = ImageEnhance.Color(im).enhance(1.08)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
    W, H = im.size
    sizes = []
    for target in (960, 1600):
        if target > W and target != 960: target = W
        t = min(target, W)
        r = im.resize((t, round(H * t / W)), Image.LANCZOS) if t != W else im
        name = f'{pid}-{t}.webp'
        r.save(f'{OUT}/{name}', 'WEBP', quality=82, method=6)
        sizes.append((t, round(H * t / W), name))
    meta[pid] = sizes
print(json.dumps(meta))
