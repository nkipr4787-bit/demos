import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    prerender: { crawl: false },
    output: { bundleStrategy: 'single' },
    appDir: 'app',
    version: { name: 'match-centre-1' }
  }
};
