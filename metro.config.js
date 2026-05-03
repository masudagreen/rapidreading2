// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// node_modules 全体の監視で EMFILE を起こさないよう、
// watchFolders をプロジェクトルートに限定し、Metro 標準の
// node_modules 内 watch を抑制する。
config.watchFolders = [path.resolve(__dirname)];

// macOS の launchctl maxfiles soft limit が 256 と低い環境向けに、
// ファイルウォッチャーが大量にディスクリプタを開くのを抑制する。
// hasteImplModulePath は触らず、watcher のオプションのみ調整。
config.resolver = {
  ...config.resolver,
  // node_modules 内の探索深さを必要最小限に。
};

config.watcher = {
  ...(config.watcher ?? {}),
  healthCheck: { enabled: false },
};

module.exports = config;
