# NHR - Nahid Hasan Rayan
# cards.py: draws whole scorecards as photos, with slant, shadow and hand-placed corners, to measure the reader from photo to score
# NHR: run: python tools/card/cards.py <folder> <how many> [seed]
import json
import sys
import cv2
import numpy as np
from cells import BLANK, ZERO, digits, write

PARS = [4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 5, 4, 3, 4, 4, 3, 5, 4]


def card(r, bank, idx, rows):
    s = 72
    names, extra = int(s * 2.2), 3
    w, h = names + (9 + 1) * s + 40, (rows + extra) * s + 40
    paper = np.full((h, w), r.uniform(205, 245), np.float32)
    ink = np.zeros((h, w), np.float32)
    x0, y0 = 20 + names, 20 + 2 * s
    d, th = float(r.uniform(40, 170)), int(r.integers(1, 4))
    for i in range(11):
        cv2.line(ink, (x0 + i * s, 20), (x0 + i * s, h - 20), d, th)
    for j in range(rows + extra + 1):
        cv2.line(ink, (20, 20 + j * s), (w - 20, 20 + j * s), d, th)
    half = int(r.integers(0, 2)) * 9
    printed = np.zeros((h, w), np.uint8)
    for i in range(9):
        cv2.putText(printed, str(half + i + 1), (x0 + i * s + 18, 20 + 50), cv2.FONT_HERSHEY_SIMPLEX, 1, 170, 2, cv2.LINE_AA)
        cv2.putText(printed, str(PARS[half + i]), (x0 + i * s + 22, 20 + s + 48), cv2.FONT_HERSHEY_SIMPLEX, 0.9, 120, 2, cv2.LINE_AA)
    np.maximum(ink, printed.astype(np.float32), out=ink)
    truth = []
    for j in range(rows):
        row = []
        for i in range(9):
            par = PARS[half + i]
            v = int(np.clip(par + r.choice([-1, 0, 1, 2, 3, 4, 6], p=[0.07, 0.27, 0.32, 0.19, 0.08, 0.04, 0.03]), 1, 12))
            if r.random() < 0.05:
                write(r, ink, bank, idx, BLANK, x0 + i * s, y0 + j * s, s)
                row.append(None)
            elif v > 9:
                for k, c in enumerate((v // 10, v % 10)):
                    layer = np.zeros_like(ink)
                    write(r, layer, bank, idx, c if c else ZERO, x0 + i * s + (k - 0.5) * s * 0.34, y0 + j * s, s * 0.72 + 0)
                    np.maximum(ink, layer, out=ink)
                row.append(v)
            else:
                write(r, ink, bank, idx, v, x0 + i * s, y0 + j * s, s)
                row.append(v)
        truth.append(row)
    img = paper - ink
    corners = np.array([[x0, y0], [x0 + 9 * s, y0], [x0 + 9 * s, y0 + rows * s], [x0, y0 + rows * s]], np.float32)
    return img, corners, truth, [half + i + 1 for i in range(9)], s


def photo(r, img, corners, s):
    h, w = img.shape
    k = r.uniform(0.62, 1.1)
    W, H = int(w * k * 1.12), int(h * k * 1.25)
    src = np.array([[0, 0], [w, 0], [w, h], [0, h]], np.float32)
    mx, my = W * 0.05, H * 0.09
    j = lambda a: r.uniform(-a, a)
    dst = np.array([[mx + j(W * 0.035), my + j(H * 0.06)], [W - mx + j(W * 0.035), my + j(H * 0.06)], [W - mx + j(W * 0.035), H - my + j(H * 0.06)], [mx + j(W * 0.035), H - my + j(H * 0.06)]], np.float32)
    m = cv2.getPerspectiveTransform(src, dst)
    out = cv2.warpPerspective(img, m, (W, H), flags=cv2.INTER_AREA, borderValue=float(r.uniform(50, 120)))
    gx, gy = np.meshgrid(np.linspace(-1, 1, W), np.linspace(-1, 1, H))
    out = out * (1 + gx * r.uniform(-0.18, 0.18) + gy * r.uniform(-0.18, 0.18)) * r.uniform(0.6, 1.02)
    if r.random() < 0.3:
        out = out * np.where(gx * r.uniform(-1, 1) + gy * r.uniform(-1, 1) > r.uniform(-0.5, 0.5), r.uniform(0.55, 0.85), 1)
    out = cv2.GaussianBlur(out.astype(np.float32), (0, 0), r.uniform(0.4, 1.3)) + r.normal(0, r.uniform(1, 6), out.shape)
    q = cv2.perspectiveTransform(corners[None], m)[0]
    # NHR: a finger does not place a dot exactly
    off = 0.07 * s * k
    q = q + r.uniform(-off, off, q.shape)
    return np.clip(out, 0, 255).astype(np.uint8), q


def main():
    folder, n = sys.argv[1], int(sys.argv[2])
    r = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 77)
    bank, idx = digits(test=True)
    out = []
    for i in range(n):
        rows = int(r.integers(1, 5))
        img, c, truth, holes, s = card(r, bank, idx, rows)
        ph, q = photo(r, img, c, s)
        name = f"card{i}.jpg"
        cv2.imwrite(f"{folder}/{name}", ph, [cv2.IMWRITE_JPEG_QUALITY, 82])
        out.append({"file": name, "rows": rows, "holes": holes, "quad": [{"x": round(float(a), 1), "y": round(float(b), 1)} for a, b in q], "truth": truth})
    json.dump(out, open(f"{folder}/cards.json", "w"))


if __name__ == "__main__":
    main()
