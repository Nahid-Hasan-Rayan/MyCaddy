# NHR - Nahid Hasan Rayan
# train.py: teaches the app's ears the sound of "Hey Mango" and of "stop", "pause", "wait" and "enough", and measures them on voices they have never heard
# run in a work folder: python3 train.py say|learn|test|save|own (see docs/evidence/wake.md for what the folder must hold)
import csv, glob, json, os, pickle, random, struct, sys
import numpy as np, onnx, scipy.signal as sg, sherpa_onnx, torch, torch.nn.functional as F
from onnx import numpy_helper as nh

RATE, SPAN, SIZE = 16000, 16, 96
rng, rnd = np.random.default_rng(7), random.Random(4)

# NHR: the first layers: loudness in 32 pitch bands, then Google's speech embedding; one moment of 96 numbers every 80 ms
_mel = [nh.to_array(i) for i in onnx.load("melspectrogram.onnx").graph.initializer if i.dims]
RE, IM = [torch.tensor(w.copy()) for w in _mel if w.shape == (257, 1, 512)]
BANK = torch.tensor([w for w in _mel if w.shape == (257, 32)][0].copy())
_g = onnx.load("embedding_model.onnx").graph
_w = {i.name: nh.to_array(i) for i in _g.initializer}
LAYERS = []
for n in _g.node:
    if n.op_type == "Conv": LAYERS.append((torch.tensor(_w[n.input[1]].copy()), torch.tensor(_w[n.input[2]].copy()) if len(n.input) > 2 else None))
    if n.op_type == "MaxPool": LAYERS.append(tuple(next(a.ints for a in n.attribute if a.name == "strides")))

# NHR: sound to moments; Wake.kt does the same sums step by step
def moments(x):
    with torch.no_grad():
        x = torch.as_tensor(np.asarray(x, np.float32) * 32767.0)[None, None]
        p = F.conv1d(x, RE, stride=160) ** 2 + F.conv1d(x, IM, stride=160) ** 2
        h = (torch.log10(torch.clamp(p[0].T @ BANK, min=10.0)) + 2)[None, None]
        for k, l in enumerate(LAYERS):
            if len(l) == 2 and isinstance(l[0], int): h = F.max_pool2d(h, l, l); continue
            h = F.conv2d(h, l[0], l[1], padding=(0, 1 if l[0].shape[3] == 3 else 0))
            if k != len(LAYERS) - 1: h = torch.clamp(F.leaky_relu(h, 0.2), min=-0.4)
        return h[0, :, :, 0].T.numpy()

# NHR: every stretch of 16 moments, and the second at which each one ends
def windows(x):
    e = moments(x)
    return np.stack([e[i - SPAN + 1:i + 1] for i in range(SPAN - 1, len(e))]) if len(e) >= SPAN else np.zeros((0, SPAN, SIZE), np.float32)
ends = lambda i: 0.76 + 0.08 * (i + SPAN - 1) + 0.0125

# NHR: a phone outdoors: room echo, thin microphones, wind, near and far voices
def pink(n, a):
    f = np.fft.rfft(rng.standard_normal(n)); f /= np.arange(1, len(f) + 1) ** (a / 2)
    y = np.fft.irfft(f, n); return y / (np.std(y) + 1e-9)
def outdoors(x):
    if rng.random() < 0.6:
        rt = rng.uniform(0.03, 0.25); n = int(rt * 2 * RATE); h = rng.standard_normal(n) * np.exp(-np.arange(n) / (rt / 3 * RATE))
        h *= rng.uniform(0.02, 0.25) / np.sqrt((h ** 2).sum() + 1e-9) * 3; h[0] = 1; x = sg.fftconvolve(x, h)[:len(x)]
    if rng.random() < 0.6: x = sg.sosfilt(sg.butter(1, [rng.uniform(60, 350), rng.uniform(3200, 7800)], "band", fs=RATE, output="sos"), x)
    p = np.sqrt(np.mean(x[np.abs(x) > np.abs(x).max() * 0.05] ** 2) + 1e-12)
    w = pink(len(x), rng.choice([0, 1, 1, 2]))
    if rng.random() < 0.3: w *= 1 + 0.8 * np.sin(np.arange(len(x)) / RATE * 2 * np.pi * rng.uniform(0.2, 2))
    x = x + w * p * 10 ** (-rng.uniform(2, 30) / 20)
    return np.clip(x / (np.abs(x).max() + 1e-9) * 0.9 * 10 ** rng.uniform(-2.2, 0), -1, 1).astype(np.float32)
# NHR: a higher or lower, quicker or slower voice
def voice(x):
    if rng.random() < 0.35: return x
    n = int(len(x) * rng.uniform(0.84, 1.19)); return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
sound = lambda c: c[4].astype(np.float32) / 32768
quiet = lambda s: np.zeros(int(RATE * s), np.float32)
def mixed(a, others, low, high):
    b = np.concatenate([sound(rnd.choice(others))] + [np.concatenate([quiet(0.2), sound(rnd.choice(others))]) for _ in range(1 + len(a) // RATE)])[:len(a)]
    a = a.copy(); a[:len(b)] += b * 10 ** (-rng.uniform(low, high) / 20); return a

# NHR: a small network on top: 16 moments in, one number out
class Net(torch.nn.Module):
    def __init__(s, h=128):
        super().__init__(); s.a = torch.nn.Linear(SPAN * SIZE, h); s.b = torch.nn.Linear(h, h); s.c = torch.nn.Linear(h, 1); s.d = torch.nn.Dropout(0.3)
    def forward(s, x): return s.c(s.d(torch.relu(s.b(s.d(torch.relu(s.a(x.flatten(1))))))))[:, 0]
def fit(yes, no, rounds):
    x = torch.from_numpy(np.concatenate([yes, no]).astype(np.float16)); y = torch.tensor([1.0] * len(yes) + [0.0] * len(no))
    k = x[::7].float(); mean, sd = k.mean((0, 1)), k.std((0, 1)) + 1e-3; net = Net(); opt = torch.optim.AdamW(net.parameters(), 1e-3, weight_decay=0.02)
    for e in range(rounds):
        net.train(); order = torch.randperm(len(x))
        for i in range(0, len(x), 512):
            b = order[i:i + 512]; v = (x[b].float() - mean) / sd
            l = F.binary_cross_entropy_with_logits(net(v + 0.1 * torch.randn_like(v)), y[b], reduction="none")
            l = (l * (1 - torch.exp(-l)) ** 1.5 * torch.where(y[b] > 0, 1 + min(1, len(no) / len(yes) / 8), 1.0)).mean(); opt.zero_grad(); l.backward(); opt.step()
        for g in opt.param_groups: g["lr"] = 5e-4 * (1 + np.cos(np.pi * (e + 1) / rounds))
    net.eval(); return net, mean, sd
def judge(m, w):
    with torch.no_grad(): return np.concatenate([torch.sigmoid(m[0]((torch.tensor(w[i:i + 4096].astype(np.float32)) - m[1]) / m[2])).numpy() for i in range(0, len(w), 4096)] or [np.zeros(0)])

# NHR: windows that end just after the word count as yes; the rest of the clip, and everything else, as no
def learn(word):
    load = lambda *f: [c for k in f for c in pickle.load(open(f"{k}.pkl", "rb"))]
    pos, neg, own, out = load(f"{word}_train"), load(f"not_{word}_train"), load("caddy_voice"), load("outdoor_train")
    yes, no, rest = [], [], []
    for c in pos:
        for r in range(6):
            x = voice(sound(c)); before = np.concatenate([quiet(1), sound(rnd.choice(neg))[-24000:], quiet(rng.uniform(0.03, 0.5))]) if rng.random() < 0.35 else quiet(rng.uniform(2, 2.4))
            before = np.concatenate([quiet(max(0, 33000 - len(before)) / RATE), before])
            after = np.concatenate([quiet(rng.uniform(0, 0.45)), sound(rnd.choice(neg))[:14000]]) if rng.random() < 0.65 else quiet(0.5)
            a = np.concatenate([before, x * rng.uniform(0.5, 1), after, quiet(0.3)]).astype(np.float32)
            # NHR: a loudspeaker beside the microphone makes the caddy as loud as the golfer, or louder
            if r % 3 > (0 if word == "stop" else 1): a = mixed(a, own, -9, 20)
            if rng.random() < 0.3: a = mixed(a, out, 9, 34)
            end = (len(before) + len(x)) / RATE
            for i, w in enumerate(windows(outdoors(a))):
                d = ends(i) - end
                if -0.05 <= d <= 0.20: yes.append(w.astype(np.float16))
                elif (d < -0.5 and rng.random() < 0.15) or (d > 1.4 and rng.random() < 0.3): no.append(w.astype(np.float16))
    for c in neg + own + neg + out + out:
        a = np.concatenate([quiet(rng.uniform(0.5, 2)), voice(sound(c)), quiet(0.4)])
        if c[2] != "calm" and rng.random() < 0.25: a = mixed(a, own, -9, 20)
        if rng.random() < 0.3: a = mixed(a, out, 9, 34)
        rest.append(windows(outdoors(a)).astype(np.float16))
    rest = np.concatenate(rest); some = rest[::6]
    m = fit(yes, np.concatenate([no, some]), 8)
    # NHR: what fooled the first try is shown again, twice
    hard = rest[judge(m, rest) > 0.05]
    m = fit(yes, np.concatenate([no, some, hard, hard]), 16); pickle.dump(m, open(f"{word}_model.pkl", "wb"))

# NHR: the weights as Wake.kt reads them
def save(path, words):
    with open(path, "wb") as f:
        i = lambda *a: [f.write(struct.pack("<i", x)) for x in a]; fl = lambda a: f.write(np.ascontiguousarray(np.asarray(a, "<f4")).tobytes())
        i(0x5243484E); fl(BANK.numpy()); i(len(LAYERS))
        for l in LAYERS:
            if isinstance(l[0], int): i(1, l[0]); continue
            w = l[0].numpy(); to, frm, t, k = w.shape; i(0, t, k, frm, to); fl(w.transpose(2, 3, 1, 0)); fl(l[1].numpy() if l[1] is not None else np.zeros(to))
        i(len(words))
        for name, (net, mean, sd) in words:
            i(len(name)); f.write(name.encode()); i(net.a.out_features); fl(mean); fl(sd)
            for layer in (net.a, net.b, net.c): fl(layer.weight.detach().numpy().T); fl(layer.bias.detach().numpy())

# NHR: how often the word is caught on held-out voices, and how often something else is taken for it; two moments in a row must agree
def test(word, limit):
    m = pickle.load(open(f"{word}_model.pkl", "rb")); best = lambda x: (lambda s: float(np.minimum(s[1:], s[:-1]).max()))(judge(m, windows(x)))
    for name in [f"{word}_test", f"not_{word}_test", "outdoor_test", "caddy_voice"]:
        c = pickle.load(open(f"{name}.pkl", "rb")); hits = [best(outdoors(np.concatenate([quiet(2), sound(k), quiet(0.6)]))) > limit for k in c]
        print(name, sum(hits), "of", len(hits), f"in {sum(len(k[4]) for k in c) / RATE / 3600:.2f} h")

# NHR: clips of one list of sentences by many computer-made voices; whole speakers are kept apart for the test
def say(out, voices, texts, count, held_out):
    clips = []
    for kind, tts, speakers, share in voices:
        ids = [i for i in range(speakers) if (i % 9 == 0) == held_out]
        for _ in range(int(count * share)):
            t = rnd.choice(texts); who = rnd.choice(ids); a = tts.generate(t, sid=who, speed=rnd.uniform(0.8, 1.25)); y = sg.resample_poly(np.array(a.samples, np.float32), RATE, a.sample_rate)
            keep = np.nonzero(np.abs(y) > np.abs(y).max() * 0.02)[0]; y = y[keep[0]:keep[-1] + 1]
            clips.append((0, t, kind, who, (y / np.abs(y).max() * 16000).astype(np.int16)))
    pickle.dump(clips, open(out, "wb"))

# NHR: plays each of the caddy's own recordings to the ears, and writes beside it how much it sounds like "stop" and like the name
def own(lines, clips, index):
    import hashlib, soundfile
    ix = json.load(open(index)); m = [pickle.load(open(f"{w}_model.pkl", "rb")) for w in ("stop", "name")]
    for l in json.load(open(lines)):
        x, r = soundfile.read(f"{clips}/{hashlib.sha1(l['text'].encode()).hexdigest()[:16]}.wav", dtype="float32"); x = np.concatenate([quiet(2.1), sg.resample_poly(x, RATE, r).astype(np.float32) / np.abs(x).max() * 0.5, quiet(0.3)])
        w = [windows(x), windows(outdoors(x)), windows(outdoors(x))]
        best = [max(float(np.minimum(s[1:], s[:-1]).max()) for s in (judge(k, y) for y in w)) for k in m]
        ix[l["key"]] = ix[l["key"]][:2] + [round(b * 100) for b in best]
    json.dump(ix, open(index, "w"), separators=(",", ":"))

if __name__ == "__main__":
    what = sys.argv[1]
    if what == "learn": [learn(w) for w in sys.argv[2:]]
    elif what == "test": test(sys.argv[2], float(sys.argv[3]))
    elif what == "own": own(*sys.argv[2:5])
    elif what == "save": save(sys.argv[2], [(w, pickle.load(open(f"{w}_model.pkl", "rb"))) for w in ("name", "stop")])
    else: print("say is called from a short script of your own that opens the voices; learn, test and save run from here")
