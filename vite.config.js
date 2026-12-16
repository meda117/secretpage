import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { writeFileSync } from 'fs'

const BUILD_ID = Date.now().toString(36)

function versionManifestPlugin() {
  return {
    name: 'secretpage-version-manifest',
    closeBundle() {
      try {
        writeFileSync(
          resolve(__dirname, 'dist', 'version.json'),
          JSON.stringify({ v: BUILD_ID }),
          'utf-8'
        )
      } catch {}
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), versionManifestPlugin()],
  base: '/',
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        games: resolve(__dirname, 'games.html'),
      },
    },
  },
})
