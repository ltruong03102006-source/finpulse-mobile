module.exports = function (api) {
  api.cache(true);

  return {
    presets: [['babel-preset-expo'], 'nativewind/babel'],
    plugins: [
      // If using Reanimated v4+ (react-native-reanimated 4.x), keep worklets plugin last:
      'react-native-worklets/plugin',
      // If your target repo uses Reanimated v3.x instead, replace the line above with:
      // 'react-native-reanimated/plugin',
    ],
  };
};
