# NHR - Nahid Hasan Rayan
# train.py: teaches word numbers so that sentences with the same meaning land close together, then saves them for the phone
#
# Steps:  npx tsx tools/brain/list.ts sentences.json
#         python tools/brain/train.py sentences.json <word vectors folder> <teacher folder>
# Word vectors: potion-base-8M (MIT licence), files model.safetensors and tokenizer.json
# Teacher: all-MiniLM-L6-v2 (Apache 2.0), files model.onnx and tokenizer.json; used here only, never on the phone
# Needs:  pip install torch onnxruntime "tokenizers<1" safetensors wordfreq
import base64, json, pathlib, random, re, sys
import numpy as np, onnxruntime, torch, wordfreq
import torch.nn.functional as F
from safetensors.numpy import load_file
from tokenizers import Tokenizer

DIM, ROUNDS, BATCH, SHARP = 128, 9, 128, 20.0
random.seed(1); torch.manual_seed(1); torch.set_num_threads(2)
source, vectors, teacher = sys.argv[1:4]
data = json.load(open(source))
train = sorted(map(tuple, data["train"]))
labels = sorted({l for _, l in train})
y = torch.tensor([labels.index(l) for _, l in train])

# NHR: start from public word vectors, cut down to 128 numbers a word
cut = Tokenizer.from_file(f"{vectors}/tokenizer.json"); cut.no_padding(); cut.no_truncation()
table = load_file(f"{vectors}/model.safetensors")["embeddings"].astype("f4")
own = {w for s, _ in train for w in s.split()}
words = sorted(own | {w for w in wordfreq.top_n_list("en", 9000) if re.fullmatch("[a-z]{2,}", w)})
index = {w: i for i, w in enumerate(words)}
start = np.stack([table[cut.encode(w, add_special_tokens=False).ids].sum(0) for w in words])
start = start @ np.linalg.svd(start, full_matrices=False)[2][:DIM].T
start = torch.tensor(start / np.linalg.norm(start, axis=1).mean())

# NHR: the teacher says how alike two sentences are; the small model learns to agree
def teach(sentences):
    tok = Tokenizer.from_file(f"{teacher}/tokenizer.json"); tok.enable_padding(); tok.enable_truncation(64)
    run = onnxruntime.InferenceSession(f"{teacher}/model.onnx"); out = []
    for k in range(0, len(sentences), 64):
        e = tok.encode_batch(sentences[k:k + 64])
        a = {"input_ids": [x.ids for x in e], "attention_mask": [x.attention_mask for x in e], "token_type_ids": [x.type_ids for x in e]}
        h = run.run(None, {i.name: np.array(a[i.name], "i8") for i in run.get_inputs()})[0]
        m = np.array(a["attention_mask"])[..., None]; out.append((h * m).sum(1) / m.sum(1))
    return F.normalize(torch.tensor(np.concatenate(out)), dim=1)

numbers = torch.nn.EmbeddingBag.from_pretrained(torch.cat([start, torch.zeros(1, DIM)]), freeze=False, mode="sum", padding_idx=len(words))
def encode(lists):
    t = torch.full((len(lists), max(1, max(map(len, lists)))), len(words))
    for i, l in enumerate(lists): t[i, :len(l)] = torch.tensor(l, dtype=torch.long)
    return F.normalize(numbers(t), dim=1)
ids = lambda s: [index[w] for w in s.split() if w in index]
X = [ids(s) for s, _ in train]
def nearest(q, bank, hide=None):
    s = q @ bank.T * SHARP
    if hide is not None: s = s.masked_fill(hide, -1e4)
    return torch.full((len(q), len(labels)), -1e4).scatter_reduce(1, y.expand(len(q), -1), s, "amax")

# NHR: people start with "um" or "can you tell me" and drop words, so training sentences do too
FILL = [ids(x) for x in ["hey", "um so", "okay", "please", "can you tell me", "i want to know", "tell me", "well", "excuse me", "i think", "now", "then", "again", "today"]]
def vary(l):
    r = [w for w in l if random.random() > .12] or l
    if random.random() < .25: r = random.choice(FILL) + r
    return r + random.choice(FILL) if random.random() < .1 else r

agree = teach([s for s, _ in train])
first = numbers.weight.detach().clone()
turn = (1 / torch.bincount(y).float().sqrt())[y]
# NHR: a plain classifier on top pulls each meaning together; it is only used while training
head = torch.nn.Linear(DIM, len(labels))
opt = torch.optim.Adam([*numbers.parameters(), *head.parameters()], lr=3e-3)
held = [(ids(s), l) for s, l in data["held"] if l != "none"]
for r in range(ROUNDS):
    total = 0
    for step in range(len(X) // BATCH):
        if step % 8 == 0: bank = encode(X).detach()
        b = torch.multinomial(turn, BATCH); q = encode([vary(X[i]) for i in b])
        loss = F.cross_entropy(nearest(q, bank, b[:, None] == torch.arange(len(X))[None]), y[b], label_smoothing=.05)
        loss = loss + F.cross_entropy(head(F.dropout(q, .2) * 8), y[b], label_smoothing=.05)
        loss = loss + 20 * (q @ q.T - agree[b] @ agree[b].T).pow(2).mean() + (numbers.weight - first).pow(2).sum(1).mean()
        opt.zero_grad(); loss.backward(); opt.step(); total += loss.item()
    if not held: print(f"round {r + 1}: loss {total / (step + 1):.2f}"); continue
    with torch.no_grad(): o = nearest(encode([h for h, _ in held]), encode(X)).argmax(1)
    print(f"round {r + 1}: loss {total / (step + 1):.2f}, held out right {sum(labels[i] == l for i, (_, l) in zip(o, held))} of {len(held)}")

E = numbers.weight.detach().numpy()[:-1]
scale = float(np.abs(E).max()) / 127
tell = [int(255 * min(1, .0012 / (.0012 + wordfreq.word_frequency(w, "en")))) for w in words]
for w in ("what", "why", "how", "when", "where", "who", "which", "not", "i", "you", "it", "is", "do"): tell[index[w]] = min(tell[index[w]], 60)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
out = {"dim": DIM, "words": " ".join(words), "scale": round(scale, 6), "data": b64(np.round(E / scale).astype("i1")), "tell": b64(np.array(tell, "u1")), "labels": labels, "examples": [";".join(s for s, l in train if l == x) for x in labels]}
target = pathlib.Path(__file__).parents[2] / "app/src/brain/model.json"
target.write_text(json.dumps(out, separators=(",", ":")))
print(f"{len(train)} sentences, {len(labels)} meanings, {len(words)} words, saved {target.stat().st_size // 1024} KB")
