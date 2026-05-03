module.exports = {
  root: true,
  extends: ['expo'],
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'web-build/',
    '.expo/',
    'playwright-report/',
    'test-results/',
    // 辞書生成用のローカルスクリプト（ランタイムには含まれない）
    'scripts/',
  ],
};
