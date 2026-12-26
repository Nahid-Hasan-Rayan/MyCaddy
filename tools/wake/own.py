# NHR - Nahid Hasan Rayan
# own.py: makes others.bin, the sounds that are not the golfer's "Hey Mango", which the phone needs when it learns a golfer's own voice
# run in the work folder of train.py: python3 own.py others.bin rows   (per_feats.pkl holds what the network sees in other people's sentences)
import pickle, struct, sys
import numpy as np

# NHR: rows of numbers from the middle of the network, one byte each
def save(path, rows):
    mean, scale, top = rows.mean(0), rows.std(0) + 0.05, rows.max(0) + 1e-6
    f4 = lambda a: np.asarray(a, ">f4").tobytes()
    with open(path, "wb") as f:
        f.write(struct.pack(">ii", *rows.shape) + f4(mean) + f4(scale) + f4(top) + np.round(rows / top * 255).astype(np.uint8).tobytes())

if __name__ == "__main__":
    # NHR: the ones that came closest to being taken for the name teach the most
    _, _, rows, _, sure = pickle.load(open("per_feats.pkl", "rb"))
    save(sys.argv[1], rows[np.argsort(-sure)[:int(sys.argv[2])]])
