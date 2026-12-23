// NHR - Nahid Hasan Rayan
// metro.config.js: lets the app bundle the shared engine and contracts from the repo root
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const root = path.resolve(__dirname, "..");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.join(root, "engine"), path.join(root, "contracts"), path.join(root, "packs")];
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules"), path.join(root, "node_modules")];
// NHR: the caddy's recorded voice is one sound file
config.resolver.assetExts.push("bin");
module.exports = config;
