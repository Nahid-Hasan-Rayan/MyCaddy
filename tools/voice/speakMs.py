# NHR - Nahid Hasan Rayan
# speakMs.py: records the caddy's Malay with the same calm blend of voices as its English, and packs every piece into one sound file
#
# Steps:  npx tsx tools/voice/linesMs.ts lines-ms.json
#         python tools/voice/speakMs.py lines-ms.json <kokoro-multi-lang-v1_0 folder> <work folder>
# Voice engine: Kokoro 82M v1.0 (Apache 2.0). It has no Malay of its own, so the sounds of each word come from eSpeak NG's Malay rules.
# Needs:  pip install onnxruntime phonemizer-fork espeakng-loader numpy, and ffmpeg
import hashlib, json, logging, pathlib, subprocess, sys
import espeakng_loader, numpy as np, onnxruntime
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend

# NHR: the same voices and shares as in speak.py, with their places in this engine
BLEND = {26: .5, 27: .3, 16: .2}
SPEED, RATE, LOUD = .86, 24000, .075
lines, engine, work = json.load(open(sys.argv[1])), sys.argv[2], pathlib.Path(sys.argv[3])
part, parts = (int(x) for x in sys.argv[4].split("/")) if len(sys.argv) > 4 else (0, 1)
work.mkdir(parents=True, exist_ok=True)
target = pathlib.Path(__file__).parents[2] / "app"

quiet = logging.getLogger("quiet"); quiet.setLevel(50)
said = {l: EspeakBackend(l, preserve_punctuation=True, with_stress=True, logger=quiet, language_switch="remove-flags") for l in ("ms", "en-us")}
tokens = {}
for l in open(f"{engine}/tokens.txt", encoding="utf8"):
    a, b = l.rstrip("\n").rsplit(" ", 1); tokens[a] = int(b)
voices = np.fromfile(f"{engine}/voices.bin", "f4").reshape(-1, 510, 1, 256)
style = sum(w * voices[i] for i, w in BLEND.items())
o = onnxruntime.SessionOptions(); o.intra_op_num_threads = 1 if parts > 1 else 2
model = onnxruntime.InferenceSession(f"{engine}/{next(p.name for p in pathlib.Path(engine).glob('model*.onnx'))}", o)

# NHR: English golf words keep their English sound
ENGLISH = {"driver", "putter", "hybrid", "wedge", "pitching", "sand", "gap", "lob", "birdie", "bogey", "eagle", "par", "green", "fairway", "bunker", "tee", "putt", "chip", "pitch", "slice", "hook", "fade", "draw", "swing", "grip", "rough", "rake", "mango", "mycaddy", "rayan", "nahid", "wikipedia", "stableford", "scramble", "skins", "gross", "loft", "bounce", "carry", "break", "dogleg", "handicap", "gps", "divot", "topping", "backswing", "downswing", "lay", "up", "double", "buggy", "caddy", "golf", "app"}

def sounds(text):
    out, run, now = [], [], None
    def flush():
        if run: out.append(said[now].phonemize([" ".join(run)])[0].strip())
    for w in text.replace('"', "").split():
        l = "en-us" if w.strip(".,!?:;'").lower() in ENGLISH else "ms"
        if l != now: flush(); run.clear(); now = l
        run.append(w)
    flush()
    return " ".join(out).replace("ɾr", "ɾ")

# NHR: cut the silence at both ends, set one loudness for every piece, and fade the edges so joins do not click
def tidy(x):
    loud = np.where(np.abs(x) > .012)[0]
    if len(loud): x = x[max(0, loud[0] - 480):loud[-1] + 1200]
    voiced = x[np.abs(x) > .02]
    x = np.clip(x * LOUD / (np.sqrt((voiced ** 2).mean()) if len(voiced) else 1), -.95, .95)
    if len(x) > 960: x[:240] *= np.linspace(0, 1, 240); x[-720:] *= np.linspace(1, 0, 720)
    return x

def aac(x, out):
    raw = np.round(x * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "28k", "-f", "adts", str(out)], input=raw, check=True)

for i, l in enumerate(lines):
    out = work / (hashlib.sha1(l["text"].encode()).hexdigest()[:16] + ".aac"); l["file"] = out
    if i % parts != part or out.exists(): continue
    t = [tokens[c] for c in sounds(l["text"]) if c in tokens][:505]
    x = model.run(None, {"tokens": np.array([[0, *t, 0]], np.int64), "style": style[len(t)].astype("f4"), "speed": np.array([SPEED], "f4")})[0].reshape(-1)
    aac(tidy(x.astype("f4")), out)
    if i % 100 < parts: print(i, len(lines), flush=True)
if parts > 1: sys.exit()

index, sound = {}, bytearray()
for key, seconds in (("~comma", .12), ("~stop", .34)):
    aac(np.zeros(int(RATE * seconds), "f4"), work / "rest.aac"); b = (work / "rest.aac").read_bytes(); index[key] = [len(sound), len(b)]; sound += b
for l in lines:
    b = l["file"].read_bytes(); index[l["key"]] = [len(sound), len(b)]; sound += b
(target / "assets/voice/calm-ms.bin").write_bytes(sound)
(target / "src/voice/calm-ms.json").write_text(json.dumps(index, separators=(",", ":")))
print(f"{len(index)} pieces, {len(sound) / 1e6:.1f} MB")
