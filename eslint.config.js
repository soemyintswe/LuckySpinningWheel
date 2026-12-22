import js from '@eslint/js'

export default [
  { ignores: ['dist/**', 'node_modules/**', 'functions/**'] },
  js.configs.recommended,
  { files: ['**/*.{js,jsx}'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } }, globals: { window: 'readonly', document: 'readonly', navigator: 'readonly', localStorage: 'readonly', crypto: 'readonly', setTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', clearTimeout: 'readonly', console: 'readonly', URL: 'readonly', URLSearchParams: 'readonly', Blob: 'readonly', globalThis: 'readonly', Uint32Array: 'readonly', Date: 'readonly' } }, rules: { 'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z]|^React$', argsIgnorePattern: '^_' }], 'no-empty': ['error', { allowEmptyCatch: true }] } }
]
