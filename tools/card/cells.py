# NHR - Nahid Hasan Rayan
# cells.py: draws scorecard boxes with real handwritten digits in them, for training and for measuring the card reader
import gzip
import os
import numpy as np
import cv2

HOME = os.environ.get("MNIST", "/tmp/ocr")
# NHR: what the reader can say about a box: empty, a score from 1 to 9, or something it will not guess
BLANK, OTHER, CLASSES = 0, 10, 11
# NHR: a nought as part of "10", for whole cards only
ZERO = -1
SIZE = 32


# NHR: the handwritten digits; the test set was written by other people than the training set
def digits(test=False):
    n = "t10k" if test else "train"
    with gzip.open(f"{HOME}/{n}-images-idx3-ubyte.gz") as f:
        x = np.frombuffer(f.read(), np.uint8, offset=16).reshape(-1, 28, 28)
    with gzip.open(f"{HOME}/{n}-labels-idx1-ubyte.gz") as f:
        y = np.frombuffer(f.read(), np.uint8, offset=8)
    return x, [np.flatnonzero(y == d) for d in range(10)]


# NHR: one digit as a mask from 0 to 1, tall pixels high, with a pen from fine to thick
def glyph(r, src, tall, squeeze=1.0):
    big = cv2.resize(src, (112, 112), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    k = r.integers(0, 4)
    if k < 3:
        big = cv2.erode(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 3, 2 * k + 3))) if r.random() < 0.75 else big
    if big.max() < 0.35:
        big = cv2.resize(src, (112, 112)).astype(np.float32) / 255
    big = big / big.max()
    s = tall / 80.0
    a, sh = np.deg2rad(r.uniform(-12, 12)), r.uniform(-0.15, 0.15)
    w = s * r.uniform(0.8, 1.15) * squeeze
    m = np.array([[np.cos(a) * w, (-np.sin(a) + sh) * s], [np.sin(a) * w, np.cos(a) * s]], np.float32)
    return big, m


# NHR: lays a mask onto the box with its middle at (cx, cy)
def lay(ink, g, m, cx, cy, dark):
    t = np.array([cx, cy], np.float32) - m @ np.array([56, 56], np.float32)
    h, w = ink.shape
    out = cv2.warpAffine(g, np.hstack([m, t[:, None]]), (w, h), flags=cv2.INTER_AREA)
    np.maximum(ink, np.clip(out, 0, 1) * dark, out=ink)


# NHR: writes what one box holds onto an ink layer; x, y, s are the box's left, top and size
def write(r, ink, bank, idx, what, x, y, s):
    dark = r.uniform(60, 190)
    cx, cy = x + s * r.uniform(0.4, 0.6), y + s * r.uniform(0.4, 0.6)
    pick = lambda d: bank[r.choice(idx[d])]
    if 1 <= what <= 9 or what == ZERO:
        tall = s * r.uniform(0.38, 0.82)
        g, m = glyph(r, pick(max(0, what)), tall)
        lay(ink, g, m, cx, cy, dark)
        if r.random() < 0.28:
            ring = s * r.uniform(0.36, 0.47)
            c, th = (int(cx), int(cy)), max(1, int(round(s * r.uniform(0.02, 0.045))))
            layer = np.zeros_like(ink)
            for q in range(1 if r.random() < 0.75 else 2):
                e = ring - q * s * 0.07
                if r.random() < 0.5:
                    cv2.ellipse(layer, c, (int(e), int(e * r.uniform(0.85, 1.1))), r.uniform(-20, 20), r.uniform(0, 40), 360, dark, th, cv2.LINE_AA)
                else:
                    cv2.rectangle(layer, (int(cx - e), int(cy - e)), (int(cx + e), int(cy + e)), dark, th, cv2.LINE_AA)
            np.maximum(ink, layer, out=ink)
    elif what == OTHER:
        k = r.random()
        if k < 0.6:
            tall = s * r.uniform(0.38, 0.7)
            for j, d in enumerate((1 if r.random() < 0.85 else 2, r.integers(0, 10))):
                g, m = glyph(r, pick(d), tall, 0.75)
                lay(ink, g, m, cx + (j - 0.5) * tall * r.uniform(0.5, 0.75), cy, dark)
        elif k < 0.75:
            g, m = glyph(r, pick(0), s * r.uniform(0.38, 0.8))
            lay(ink, g, m, cx, cy, dark)
        else:
            layer = np.zeros_like(ink)
            th = max(1, int(round(s * r.uniform(0.03, 0.06))))
            e = s * r.uniform(0.15, 0.32)
            j = lambda: r.uniform(-0.07, 0.07) * s
            if k < 0.85:
                cv2.line(layer, (int(cx - e), int(cy + j())), (int(cx + e), int(cy + j())), dark, th, cv2.LINE_AA)
            elif k < 0.93:
                cv2.line(layer, (int(cx - e + j()), int(cy - e)), (int(cx + e), int(cy + e + j())), dark, th, cv2.LINE_AA)
                cv2.line(layer, (int(cx + e), int(cy - e + j())), (int(cx - e + j()), int(cy + e)), dark, th, cv2.LINE_AA)
            else:
                p = np.stack([cx + r.uniform(-e, e, 9), cy + r.uniform(-e, e, 9)], 1).astype(np.int32)
                cv2.polylines(layer, [p], False, dark, th, cv2.LINE_AA)
            np.maximum(ink, layer, out=ink)
    # NHR: the small dots a card has for handicap strokes
    if r.random() < 0.12:
        for _ in range(r.integers(1, 3)):
            cv2.circle(ink, (int(x + s * r.uniform(0.08, 0.92)), int(y + s * r.uniform(0.08, 0.2))), max(1, int(s * 0.03)), r.uniform(60, 160), -1, cv2.LINE_AA)


# NHR: the same clean-up the app does: paper becomes 0 and ink up to 1; must match clean() in app/src/core/cardRead.ts
def clean(cell):
    f = np.sort(cell.ravel())
    n = f.size
    paper, ink = float(f[int(n * 0.8)]), float(f[int(n * 0.02)])
    return np.clip((paper - cell) / max(45.0, paper - ink), 0, 1).astype(np.float32)


# NHR: one training box: what the app would cut out of a photo, badly placed lines, shadow and all
def box(r, bank, idx, what):
    s = 44
    pad = 14
    n = s + 2 * pad
    ink = np.zeros((n, n), np.float32)
    write(r, ink, bank, idx, what, pad, pad, s)
    # NHR: bits of the neighbours' writing now and then
    if r.random() < 0.35:
        side = r.integers(0, 4)
        off = {0: (-s, 0), 1: (s, 0), 2: (0, -s), 3: (0, s)}[int(side)]
        write(r, ink, bank, idx, int(r.integers(1, 10)), pad + off[0], pad + off[1], s)
    lines = np.zeros((n, n), np.float32)
    d = r.uniform(20, 170)
    th = int(r.integers(1, 3))
    for e in (pad, pad + s):
        cv2.line(lines, (e, 0), (e, n), d, th)
        cv2.line(lines, (0, e), (n, e), d, th)
    gx, gy = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    paper = r.uniform(120, 245) + gx * r.uniform(-22, 22) + gy * r.uniform(-22, 22)
    if r.random() < 0.15:
        paper = paper - r.uniform(15, 60) * (gx * r.uniform(-1, 1) + gy * r.uniform(-1, 1) > r.uniform(-0.6, 0.6))
    img = paper - np.maximum(ink * (paper / 245), lines * (paper / 245))
    img = cv2.GaussianBlur(img, (0, 0), r.uniform(0.35, 1.5))
    img = img + r.normal(0, r.uniform(0.5, 7), img.shape)
    j = lambda: r.uniform(-0.085, 0.085) * s
    x0, y0, x1, y1 = pad + j(), pad + j(), pad + s + j(), pad + s + j()
    m = np.array([[(x1 - x0) / SIZE, 0, x0], [0, (y1 - y0) / SIZE, y0]], np.float32)
    cell = cv2.warpAffine(np.clip(img, 0, 255).astype(np.float32), m, (SIZE, SIZE), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    return clean(np.floor(cell))
