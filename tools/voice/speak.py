# NHR - Nahid Hasan Rayan
# speak.py: records the caddy's own voice, a calm blend made for this app, and packs every piece into one sound file
#
# Steps:  npx tsx tools/voice/lines.ts lines.json
#         python tools/voice/speak.py lines.json <kokoro-en-v0_19 folder> <work folder>
#         add the word more at the end to record only what is missing and keep the rest as it is
# Voice engine: Kokoro 82M (Apache 2.0). The blend below is of its stock voices, so it copies no real person's voice.
# Needs:  pip install "sherpa-onnx==1.12.26" soundfile numpy, and ffmpeg
import hashlib, json, pathlib, subprocess, sys
import numpy as np, sherpa_onnx, soundfile

BLEND = {"bm_george": .5, "bm_lewis": .3, "am_michael": .2}
NAMES = ["af", "af_bella", "af_nicole", "af_sarah", "af_sky", "am_adam", "am_michael", "bf_emma", "bf_isabella", "bm_george", "bm_lewis"]
SPEED, RATE, LOUD = .82, 24000, .075
lines, engine, work = json.load(open(sys.argv[1])), sys.argv[2], pathlib.Path(sys.argv[3])
work.mkdir(parents=True, exist_ok=True)
target = pathlib.Path(__file__).parents[2] / "app"
index, sound = {}, bytearray()
if "more" in sys.argv[4:]:
    index, sound = json.loads((target / "src/voice/calm.json").read_text()), bytearray((target / "assets/voice/calm.bin").read_bytes())
    lines = [l for l in lines if l["key"] not in index]

styles = np.fromfile(f"{engine}/voices.bin", "f4").reshape(len(NAMES), -1)
styles[0] = sum(w * styles[NAMES.index(n)] for n, w in BLEND.items())
styles.tofile(work / "voices.bin")
model = sherpa_onnx.OfflineTtsKokoroModelConfig(model=f"{engine}/model.onnx", voices=str(work / "voices.bin"), tokens=f"{engine}/tokens.txt", data_dir=f"{engine}/espeak-ng-data")
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=model, num_threads=2), max_num_sentences=1))

# NHR: cut the silence at both ends, set one loudness for every piece, and fade the edges so joins do not click
def tidy(x):
    loud = np.where(np.abs(x) > .012)[0]
    if len(loud): x = x[max(0, loud[0] - 480):loud[-1] + 1200]
    voiced = x[np.abs(x) > .02]
    x = np.clip(x * LOUD / (np.sqrt((voiced ** 2).mean()) if len(voiced) else 1), -.95, .95)
    x[:240] *= np.linspace(0, 1, 240); x[-720:] *= np.linspace(1, 0, 720)
    return x

def aac(x, out):
    raw = np.round(x * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "28k", "-f", "adts", str(out)], input=raw, check=True)

for i, l in enumerate(lines):
    out = work / (hashlib.sha1(l["text"].encode()).hexdigest()[:16] + ".aac")
    l["file"] = out
    if out.exists(): continue
    x = tidy(np.array(tts.generate(l["text"], sid=0, speed=SPEED).samples, "f4"))
    soundfile.write(out.with_suffix(".wav"), x, RATE)
    aac(x, out)
    if i % 100 == 0: print(i, len(lines), flush=True)

for key, seconds in (("~comma", .12), ("~stop", .34)):
    if key in index: continue
    aac(np.zeros(int(RATE * seconds), "f4"), work / "rest.aac"); b = (work / "rest.aac").read_bytes(); index[key] = [len(sound), len(b)]; sound += b
for l in lines:
    b = l["file"].read_bytes(); index[l["key"]] = [len(sound), len(b)]; sound += b
(target / "assets/voice/calm.bin").write_bytes(sound)
(target / "src/voice").mkdir(exist_ok=True)
(target / "src/voice/calm.json").write_text(json.dumps(index, separators=(",", ":")))
print(f"{len(index)} pieces, {len(sound) / 1e6:.1f} MB")
