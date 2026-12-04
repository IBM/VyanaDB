import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const rawBase = process.env.BASE_PATH || '/VyanaDB/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  base,
});
