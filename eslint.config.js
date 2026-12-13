const js = require('@eslint/js');

// The scripts are plain browser files that share state through window globals.
const browser = {
  window: 'readonly',
  document: 'readonly',
  getComputedStyle: 'readonly',
  matchMedia: 'readonly',
  setTimeout: 'readonly',
  Option: 'readonly',
  Chart: 'readonly',
  ORDERS: 'readonly',
  Fmt: 'readonly',
  Agg: 'readonly',
  Charts: 'readonly',
  Insights: 'readonly',
};

module.exports = [
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: browser },
  },
];
