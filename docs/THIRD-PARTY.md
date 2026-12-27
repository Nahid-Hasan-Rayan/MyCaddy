# Parts made by others

| Part | Used for | Licence |
|---|---|---|
| sherpa-onnx 1.12.26 (k2-fsa) | Runs the speech model inside the Android app | Apache 2.0 |
| ONNX Runtime (inside sherpa-onnx) | The maths behind it | MIT |
| Kroko ASR, streaming English, August 2025 (Banafo) | Turns English speech into text | **To confirm.** Sources disagree: a mirror lists the community models as CC BY-SA 4.0, and older pages of the authors say free for non-commercial use with a paid licence for commercial use |
| melspectrogram and speech_embedding (Google, as packaged by openWakeWord 0.5.1) | The first layers that turn sound into numbers, inside `words/wake.bin` | Apache 2.0 |
| CED-tiny sound tagging model (H. Dinkel and others, as packaged by k2-fsa) | Knows thunder and sirens by their sound | Apache 2.0 |
| ESC-50 clips (K. J. Piczak and Freesound authors) | Measuring the listening for thunder and sirens. Not shipped, and nothing was trained on them beyond the ESC-10 part below | CC BY-NC 3.0 |
| Kokoro 82M, v0.19 and v1.0 (hexgrad) | Recorded the caddy's English and Malay ahead of time. The model is not shipped, only the recordings | Apache 2.0 |
| eSpeak NG | Turned the words into sounds for those recordings. Not shipped | GPL 3.0, which does not cover what it produces |
| jpeg-js 0.4.4 (Eugene Ware and others) | Opens the photo of a paper card | BSD 3-Clause, with parts under Apache 2.0 |
| MNIST digits (LeCun, Cortes, Burges) | Taught the card reader handwriting. Not shipped, except six test cards drawn with them | CC BY-SA 3.0 |
| ESC-10 clips (K. J. Piczak and Freesound authors) | Outdoor sounds the detector was taught to ignore. Not shipped | CC BY |
| CLINC150 (Larson and others, 2019) | 1,549 everyday sentences, as examples of what is not a golf request, in `tools/brain/offtopic.json`. 2,020 others were used only for measuring | CC BY 3.0 |
| Computer-made voices: LibriTTS-R, VCTK, CMU Arctic and L2-ARCTIC speakers through Piper and VITS | Taught the detector the name in about a thousand voices. Not shipped | LibriTTS-R and VCTK CC BY 4.0, CMU Arctic free. **L2-ARCTIC is CC BY-NC 4.0** |

`words/wake.bin` holds the app's own detector for "Hey Mango" and "stop", trained by `tools/wake/train.py`, and `words/others.bin` what that detector sees in other sentences by the same computer-made voices (`tools/wake/own.py`). Before any commercial use, train it again without the L2-ARCTIC voices, or ask their authors.

The speech model is not in this repository. `node tools/ears/get.mjs` fetches it for the Android build and checks its fingerprint.

**Before MyCaddy is sold, or earns money in any way, ask licensing@banafo.com or use a model with a clear commercial licence.** Changing the model means changing `tools/ears/get.mjs` and running the voice test again.
