import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

const version = process.env.GITHUB_SHA ? `${pkg.version}+${process.env.GITHUB_SHA.slice(0, 7)}` : pkg.version;

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/SpaceRunner/' : './',
  define: { __SPACE_RUNNER_VERSION__: JSON.stringify(version) },
  build: { target: 'es2022' },
});
