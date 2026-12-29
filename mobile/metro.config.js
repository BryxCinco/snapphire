const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const config = getDefaultConfig(__dirname);
// The sorting rules are shared with the web app.
config.watchFolders = [path.resolve(__dirname, "../src/lib")];
module.exports = config;
