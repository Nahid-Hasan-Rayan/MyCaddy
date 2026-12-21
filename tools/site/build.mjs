// NHR - Nahid Hasan Rayan
// build.mjs: bundles the real engine and one course hole for the interactive simulation pages
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

// NHR: the pages run the same engine code as the app, so a simulation cannot drift from the product
await build({
  entryPoints: ["engine/src/index.ts"],
  bundle: true,
  format: "iife",
  globalName: "MyCaddyEngine",
  outfile: "docs/site/engine.js",
  target: "es2020",
  minify: false,
  legalComments: "none",
  banner: { js: "// Built from engine/src by tools/site/build.mjs. Do not edit by hand." },
});

// NHR: hole 1 of the course pack, for the walk and risk pages
const pack = JSON.parse(readFileSync("packs/bukit-jalil.json", "utf8"));
const holes = pack.holes.map((h) => ({ n: h.n, par: h.par, line: h.line, green: h.green, hazards: h.hazards, source: h.source }));
writeFileSync("docs/site/course.js", `// Built from packs/bukit-jalil.json by tools/site/build.mjs. Do not edit by hand.\nwindow.MyCaddyCourse = ${JSON.stringify({ name: pack.name, holes })};\n`);
console.log("site built");
