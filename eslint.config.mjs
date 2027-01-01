import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ['web-studio/build.cjs', 'web-bottopia/build.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
  globalIgnores(['public/boto/**', '.next/**', 'out/**', 'build/**', 'next-env.d.ts', '.character-venv/**', '.character-jobs/**', 'artifacts/**']),
]);

export default eslintConfig;
