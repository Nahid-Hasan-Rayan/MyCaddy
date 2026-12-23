# Parts made by others

| Part | Used for | Licence |
|---|---|---|
| sherpa-onnx 1.12.26 (k2-fsa) | Runs the speech model inside the Android app | Apache 2.0 |
| ONNX Runtime (inside sherpa-onnx) | The maths behind it | MIT |
| Kroko ASR, streaming English, August 2025 (Banafo) | Turns English speech into text | **To confirm.** Sources disagree: a mirror lists the community models as CC BY-SA 4.0, and older pages of the authors say free for non-commercial use with a paid licence for commercial use |

The model is not in this repository. `node tools/ears/get.mjs` fetches it for the Android build and checks its fingerprint.

**Before MyCaddy is sold, or earns money in any way, ask licensing@banafo.com or use a model with a clear commercial licence.** Changing the model means changing `tools/ears/get.mjs` and running the voice test again.
