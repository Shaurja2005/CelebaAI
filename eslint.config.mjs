// @ts-check
import nextConfig from 'eslint-config-next';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const plugins = {
  ...nextConfig[0]?.plugins,
  ...nextConfig[1]?.plugins,
};

/** @type {import("eslint").Linter.Config[]} */
const eslintConfig = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'next-env.d.ts',
    ],
  },
  ...nextConfig,
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    plugins,
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // Code quality
      complexity: ['error', 15],
      'max-lines': ['error', { max: 350, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // Security
      'no-eval': 'error',
      'no-new-func': 'error',
      // No debug leftovers
      'no-console': 'error',
      // Test hygiene
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.property.name="only"]',
          message: 'test.only / it.only is not allowed in the final repo',
        },
        {
          selector: 'CallExpression[callee.property.name="skip"]',
          message: 'test.skip / it.skip is not allowed in the final repo',
        },
      ],
    },
  },
  {
    files: ['src/lib/data/**/*.ts'],
    rules: {
      // Static catalog/template definitions
      'max-lines': 'off',
    },
  },
  {
    files: ['src/lib/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['next', 'next/*', 'react', 'react-dom'],
              message: 'lib/domain is pure: no Next.js or React imports allowed.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['tests/**/*.ts', 'tests/**/*.tsx', 'playwright.config.ts'],
    rules: {
      'max-lines': 'off',
      'no-console': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
];

export default eslintConfig;
