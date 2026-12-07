const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Make sure garden art (.webp) and the watering chime (.wav) bundle as assets.
config.resolver.assetExts = [
  ...new Set([...config.resolver.assetExts, "webp", "wav", "mp3"]),
];

module.exports = config;
