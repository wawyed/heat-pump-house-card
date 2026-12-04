import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'docs/_build/', '.superpowers/', 'src/heat-pump-house-card.js', 'tests/*.mjs'] },
  ...tseslint.configs.recommended,
  prettier,
);
