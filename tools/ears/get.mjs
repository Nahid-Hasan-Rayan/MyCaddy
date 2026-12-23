// NHR - Nahid Hasan Rayan
// get.mjs: fetches the speech engine and its English model, checks every file against its known fingerprint, and puts them where the Android build looks
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FROM = "https://github.com/k2-fsa/sherpa-onnx/releases/download";
const HOME = new URL("../../app/modules/nhr-ears/android/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const ENGINE = { url: `${FROM}/v1.12.26/sherpa-onnx-static-link-onnxruntime-1.12.26.aar`, sha: "d835c20bd17823a36a60ecb7ccca0d6c98b9e3a4d3e55e9ae6a1f36657e9ccd0" };
const MODEL = {
  url: `${FROM}/asr-models/sherpa-onnx-streaming-zipformer-en-kroko-2025-08-06.tar.bz2`,
  files: {
    "encoder.onnx": "d4881c57449d581e0770fd53fa66c2fdc6cd167d92ece7c715e603defc96d9d4",
    "decoder.onnx": "455ba38466fce8d5a57e7db68a323b684079ca4d9e1dd93a740d9b2429aae3b1",
    "joiner.onnx": "d406f616736350e2a7df3e39398b78eb2fc1a2ca6973a19d3853fa3227e25b52",
    "tokens.txt": "396dbeb5f4858875690716084f54e90d339679d0ba3e6b5b584f3d7589254d2d",
  },
};
const print = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const check = (file, sha) => {
  if (print(file) !== sha) throw new Error(`${file} is not the file that was tested. Nothing was installed.`);
};

async function get(url, to) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status} for ${url}`);
      return writeFileSync(to, Buffer.from(await r.arrayBuffer()));
    } catch (e) {
      if (i === 4) throw e;
      console.log(`try ${i} failed, again`);
      await new Promise((f) => setTimeout(f, 3000 * i));
    }
  }
}

const assets = join(HOME, "src/main/assets/ears");
const jni = join(HOME, "src/main/jniLibs/arm64-v8a");
const jar = join(HOME, "libs/sherpa.jar");
if (existsSync(jar) && Object.entries(MODEL.files).every(([f, sha]) => existsSync(join(assets, f)) && print(join(assets, f)) === sha)) {
  console.log("The speech engine is already here.");
  process.exit(0);
}
const tmp = mkdtempSync(join(tmpdir(), "ears-"));
try {
  for (const d of [assets, jni, join(HOME, "libs")]) mkdirSync(d, { recursive: true });
  const aar = join(tmp, "engine.zip");
  await get(ENGINE.url, aar);
  check(aar, ENGINE.sha);
  execFileSync("unzip", ["-qo", aar, "classes.jar", "jni/arm64-v8a/libsherpa-onnx-jni.so", "-d", tmp]);
  const tar = join(tmp, "model.tar.bz2");
  await get(MODEL.url, tar);
  execFileSync("tar", ["xjf", tar, "-C", tmp]);
  for (const [f, sha] of Object.entries(MODEL.files)) {
    const got = join(tmp, "sherpa-onnx-streaming-zipformer-en-kroko-2025-08-06", f);
    check(got, sha);
    copyFileSync(got, join(assets, f));
  }
  copyFileSync(join(tmp, "jni/arm64-v8a/libsherpa-onnx-jni.so"), join(jni, "libsherpa-onnx-jni.so"));
  copyFileSync(join(tmp, "classes.jar"), jar);
  console.log("The speech engine is ready.");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
