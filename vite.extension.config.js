// vite.extension.config.js: builds the Chrome extension.
// It uses the same test engine and ratings as the website (from src/),
// and puts the finished extension in the extension-dist folder.
// Run it with: npm run build:extension
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'extension',            // the popup's own files live here
  base: './',                   // extensions need relative links
  build: {
    outDir: '../extension-dist',
    emptyOutDir: true,
    modulePreload: false,       // no extra helper script, keeps Chrome's security rules happy
    rollupOptions: {
      // The 3 parts of the extension: the popup, the welcome page and the background script
      input: {
        popup: 'extension/popup.html',
        welcome: 'extension/welcome.html',
        background: 'extension/background.js',
      },
      output: {
        // Chrome needs a fixed name for the background script (see manifest.json)
        entryFileNames: (chunk) => (chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
})
