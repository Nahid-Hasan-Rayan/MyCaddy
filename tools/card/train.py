# NHR - Nahid Hasan Rayan
# train.py: teaches a small network to read one scorecard box, and writes its weights for the app
# NHR: run: MNIST=<folder with the four MNIST files> python tools/card/train.py [boxes] [rounds]
import base64
import json
import sys
from multiprocessing import Pool
import numpy as np
import torch
import torch.nn as nn
from cells import BLANK, CLASSES, OTHER, box, digits

OUT = "app/src/brain/card.json"


def many(a):
    seed, n, test = a
    r = np.random.default_rng(seed)
    bank, idx = digits(test)
    what = r.choice(CLASSES, n, p=[0.13] + [0.08] * 9 + [0.15])
    return np.stack([(box(r, bank, idx, int(w)) * 255).astype(np.uint8) for w in what]), what


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.c1, self.c2, self.c3 = nn.Conv2d(1, 16, 3, padding=1), nn.Conv2d(16, 32, 3, padding=1), nn.Conv2d(32, 48, 3, padding=1)
        self.f1, self.f2 = nn.Linear(48 * 16, 64), nn.Linear(64, CLASSES)
        self.drop = nn.Dropout(0.25)

    def forward(self, x):
        for c in (self.c1, self.c2, self.c3):
            x = torch.max_pool2d(torch.relu(c(x)), 2)
        return self.f2(self.drop(torch.relu(self.f1(x.flatten(1)))))


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 400_000
    rounds = int(sys.argv[2]) if len(sys.argv) > 2 else 8
    step = 5000
    with Pool() as p:
        parts = p.map(many, [(s, step, False) for s in range(n // step)])
        test = p.map(many, [(10_000 + s, step, True) for s in range(4)])
    x, y = np.concatenate([a for a, _ in parts]), torch.tensor(np.concatenate([b for _, b in parts]))
    tx, ty = np.concatenate([a for a, _ in test]), np.concatenate([b for _, b in test])
    x, tx = torch.tensor(x), torch.tensor(tx)
    torch.manual_seed(1)
    net = Net()
    opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-3)
    size = 256
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=rounds * (len(x) // size))
    for e in range(rounds):
        net.train()
        order = torch.randperm(len(x))
        for i in range(len(x) // size):
            b = order[i * size:(i + 1) * size]
            loss = nn.functional.cross_entropy(net(x[b][:, None].float() / 255), y[b], label_smoothing=0.03)
            opt.zero_grad()
            loss.backward()
            opt.step()
            sched.step()
        net.eval()
        with torch.no_grad():
            p = torch.softmax(torch.cat([net(t[:, None].float() / 255) for t in tx.split(1000)]), 1).numpy()
        hit = p.argmax(1) == ty
        sure = p.max(1) >= 0.9
        print(e, f"right {hit.mean():.4f}  sure {sure.mean():.3f}  right when sure {hit[sure].mean():.4f}", flush=True)
    # NHR: weights as one byte each with one scale per layer; the app turns them back into numbers
    out = {"note": "Reads one scorecard box. Made by tools/card/train.py", "layers": []}
    for name in ("c1", "c2", "c3", "f1", "f2"):
        l = getattr(net, name)
        w = l.weight.detach().numpy()
        s = float(np.abs(w).max() / 127)
        out["layers"].append({"shape": list(w.shape), "scale": s, "w": base64.b64encode(np.round(w / s).astype(np.int8).tobytes()).decode(), "b": [round(float(v), 5) for v in l.bias.detach().numpy()]})
    json.dump(out, open(OUT, "w"), separators=(",", ":"))


if __name__ == "__main__":
    main()
