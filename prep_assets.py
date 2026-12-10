# Ace Solar Energy website
# Designed and built by Umer Masood Studio
# https://umermasood.com | hello@umermasood.com
# Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
# use of the code is as set out in the Investment Plan. See NOTICE.md.
# Prepares Ace brand assets for the preview build (logo variants, badges, partner logos).
import sys, os
from PIL import Image
C, OUT = sys.argv[1], sys.argv[2]
logo = Image.open(os.path.join(C, 'brand', 'Ace-Logo-1-1-e1728988987597.png')).convert('RGBA')
logo.save(os.path.join(OUT, 'img', 'ace-logo.png'))
px = logo.load(); light = logo.copy(); lp = light.load()
for y in range(logo.height):
    for x in range(logo.width):
        r, g, b, a = px[x, y]
        if a > 0 and r < 90 and g < 90 and b < 90:  # black "ACE" lettering -> white for dark backgrounds
            lp[x, y] = (255, 255, 255, a)
light.save(os.path.join(OUT, 'img', 'ace-logo-light.png'))
for src, name in [('download.webp', 'aedb'), ('REAP.webp', 'reap'), ('PEC.webp', 'pec')]:
    Image.open(os.path.join(C, 'brand', src)).convert('RGBA').save(os.path.join(OUT, 'img', 'badges', name + '.webp'), quality=90)
names = ['longi', 'canadian', 'trina', 'ja', 'jinko', 'growatt', 'aotai', 'inverex', 'fronus', 'huawei', 'knox', 'goodwe']
files = ['1-1', '2-1', '3-1', '4-1', '5', '1-2', '2-2', '4-2', '5-1', '6', '7', '8']
for f, n in zip(files, names):
    im = Image.open(os.path.join(C, 'photos', f + '.png')).convert('RGB')
    im.thumbnail((560, 315)); im.save(os.path.join(OUT, 'img', 'brands', n + '.webp'), quality=82)
print('ok')
