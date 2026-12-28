import { defineConfig } from 'vite';
/** Global-script build for hosts that already load React 18. Exposes window.TalentFlow.App. */
export default defineConfig({ define: { 'process.env.NODE_ENV': '"production"' }, esbuild: { jsx: 'transform' }, oxc: { jsx: { runtime: 'classic' } }, build: { outDir: 'dist-embed', lib: { entry: 'src/embed.jsx', name: 'TalentFlow', formats: ['iife'], fileName: () => 'talentflow.js' }, rollupOptions: { external: ['react'], output: { globals: { react: 'React' } } } } });
