const { getDefaultConfig } = require("expo/metro-config");
const { withStorybook } = require("@storybook/react-native/metro/withStorybook");

// Storybook replaces the app's /storybook route, and is stripped from normal builds.
module.exports = withStorybook(getDefaultConfig(__dirname), {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK === "true",
  configPath: "./.rnstorybook",
});
