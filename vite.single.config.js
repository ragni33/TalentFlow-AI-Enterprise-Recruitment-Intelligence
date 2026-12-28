import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
/** One HTML file with styles, script and fonts inside. Opens without a server. */
export default defineConfig({ plugins: [react(), viteSingleFile()], base: './', build: { outDir: 'dist-single', assetsInlineLimit: 100000000 } });
