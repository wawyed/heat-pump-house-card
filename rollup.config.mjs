import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';

export default {
  input: 'src/index.ts',
  output: { file: 'dist/heat-pump-house-card.js', format: 'es' },
  plugins: [
    resolve(),
    typescript({ include: ['src/**/*.ts'], noEmit: false }),
    !process.env.ROLLUP_WATCH && terser(),
  ],
};
