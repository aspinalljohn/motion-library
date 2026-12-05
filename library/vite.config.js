import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(import.meta.dirname),
  base: './',
  publicDir: path.resolve(import.meta.dirname, '../public'),
  plugins: [react()],
  build: {outDir: path.resolve(import.meta.dirname, 'dist'), emptyOutDir: true, chunkSizeWarningLimit: 4000},
  server: {port: 5199, fs: {allow: [path.resolve(import.meta.dirname, '..')]}},
});
