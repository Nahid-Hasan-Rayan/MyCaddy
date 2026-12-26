# NHR - Nahid Hasan Rayan
# pack.py: puts the pictures from swing.c on one sheet, with the times and the path of the club head beside them
#
# Steps:  gcc -O3 -march=native -ffast-math -o swing swing.c -lm -lpthread
#         ./swing 0 60 520 410 12 > frames.rgb
#         python3 pack.py ./swing frames.rgb
import json, pathlib, subprocess, sys
import numpy as np
from PIL import Image

W, H, COLUMNS = 520, 410, 8
app = pathlib.Path(__file__).parents[2] / "app"
info = json.loads(subprocess.run([sys.argv[1]], capture_output=True, text=True).stdout)
frames = np.fromfile(sys.argv[2], "u1").reshape(-1, H, W, 3)
assert len(frames) == len(info["at"])
rows = -(-len(frames) // COLUMNS)
sheet = np.zeros((rows * H, COLUMNS * W, 3), "u1")
for i, f in enumerate(frames): sheet[i // COLUMNS * H:(i // COLUMNS + 1) * H, i % COLUMNS * W:(i % COLUMNS + 1) * W] = f
(app / "assets/swing").mkdir(parents=True, exist_ok=True)
Image.fromarray(sheet).save(app / "assets/swing/swing.webp", quality=80, method=6)
Image.fromarray(frames[0]).save(app / "assets/swing/still.webp", quality=86, method=6)
at = [round(t, 4) for t in info["at"]]; at[0] = 0
(app / "src/core/swingFrames.ts").write_text(f"""// NHR - Nahid Hasan Rayan
// swingFrames.ts: when each picture of the swing begins, and the path of the club head on it; written by tools/swing/pack.py

// NHR: pictures beside each other and below each other on the sheet
export const COLUMNS = {COLUMNS};
export const ROWS = {rows};
// NHR: seconds from the start, one for each picture
export const SWING_TIMES: readonly number[] = {json.dumps(at)};
// NHR: across, down (both as shares of the picture) and seconds
export const HEAD_PATH: readonly (readonly [number, number, number])[] = {json.dumps(info["head"], separators=(",", ":"))};
""")
print(len(frames), "pictures,", rows, "rows,", (app / "assets/swing/swing.webp").stat().st_size // 1024, "KB")
