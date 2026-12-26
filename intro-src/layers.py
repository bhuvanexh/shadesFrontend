"""
Cuts the opening's still (hero.jpg) into two layers, so the man stands in front of the billboard and
the two can move apart (Phase 56, spec 16). The railing between them is drawn in intro.css.

    public/intro/billboard.webp   the billboard and the wall, with nobody and no railing in front
    public/intro/watcher.webp     the man, on a clear background

    python intro-src/layers.py    (needs Pillow and numpy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).parent
OUT = HERE.parent / 'public' / 'intro'
WIDTH = 1600
NIGHT = (6, 3, 14)

src = Image.open(HERE / 'hero.jpg').convert('RGB')
scale = WIDTH / src.width
a = np.asarray(src.resize((WIDTH, round(src.height * scale)), Image.LANCZOS)).astype(np.float32)
h, w = a.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
sx, sy = xx / scale, yy / scale  # in the still's own pixels


def grow(mask, px):
    return np.asarray(Image.fromarray(mask).filter(ImageFilter.MaxFilter(px)))


def shrink(mask, px):
    return np.asarray(Image.fromarray(mask).filter(ImageFilter.MinFilter(px)))


# How dark each point is, softly, so the cut keeps smooth edges.
dark = (np.clip((74 - a.max(axis=2)) / 34, 0, 1) * 255).astype(np.uint8)
rail = sy > 526 - sx * 0.027
beside = (sy > 498) & (sy < 522) & (sx > 911)  # where the railing leaves his coat
man = np.where((sx > 737) & (sx < 926) & (sy > 212) & ~beside, dark, 0).astype(np.uint8)
man = np.maximum(man, shrink(grow(man, 27), 27))  # close the pinholes

ys, xs = np.where(man > 12)
box = (xs.min() - 2, ys.min() - 2, xs.max() + 3, h)
cut = np.zeros((h, w, 4), np.uint8)
cut[..., :3] = NIGHT
cut[..., 3] = man
Image.fromarray(cut).crop(box).save(OUT / 'watcher.webp', quality=86, method=6)

# What was behind them: spread the colours around the hole into it, from coarse to fine.
hole = grow(np.maximum(np.where(rail, dark, 0).astype(np.uint8), man), 15) > 10


def fill(img, keep):
    """Fills what isn't kept from its surroundings (a small image pyramid)."""
    if min(img.shape[:2]) <= 2 or keep.all():
        mean = img[keep].mean(axis=0) if keep.any() else np.zeros(3)
        return np.where(keep[..., None], img, mean)
    hh, ww = (img.shape[0] + 1) // 2, (img.shape[1] + 1) // 2
    pad = ((0, hh * 2 - img.shape[0]), (0, ww * 2 - img.shape[1]))
    k = np.pad(keep, pad, mode='edge').astype(np.float32)
    v = np.pad(img * keep[..., None], (*pad, (0, 0)), mode='edge')
    ks = k.reshape(hh, 2, ww, 2).sum(axis=(1, 3))
    vs = v.reshape(hh, 2, ww, 2, 3).sum(axis=(1, 3))
    small = fill(vs / np.maximum(ks, 1e-6)[..., None], ks > 0)
    up = [
        np.asarray(Image.fromarray(small[..., c].astype(np.float32)).resize((ww * 2, hh * 2), Image.BICUBIC))
        for c in range(3)
    ]
    return np.where(keep[..., None], img, np.stack(up, axis=-1)[: img.shape[0], : img.shape[1]])


full = np.clip(fill(a, ~hole), 0, 255).astype(np.uint8)
soft = np.asarray(Image.fromarray(full).filter(ImageFilter.GaussianBlur(9)))
board = Image.fromarray(np.where(hole[..., None], soft, full))
board = board.filter(ImageFilter.UnsharpMask(radius=1.6, percent=80, threshold=2))
# The still has a pale line along its top edge.
board.crop((0, 6, w, h)).save(OUT / 'billboard.webp', quality=84, method=6)

for f in ('billboard.webp', 'watcher.webp'):
    print(f, Image.open(OUT / f).size, f'{(OUT / f).stat().st_size / 1024:.0f} kB')
