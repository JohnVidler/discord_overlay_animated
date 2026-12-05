import react from '@vitejs/plugin-react'
import { readFile } from 'node:fs/promises'
import { defineConfig, type Plugin } from 'vite'

// Vite notices new files in public/ after a short delay, which is too late for
// sprites the reader has only just made. Serve user folders straight from disk.
const generatedSprites: Plugin = {
  name: 'generated-sprites',
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const path = request.url?.match(/^\/sprites\/\d+\/[\w-]+\.png$/)?.[0]
      if (!path) return next()
      try {
        const image = await readFile(new URL(`./public${path}`, import.meta.url))
        response.setHeader('Content-Type', 'image/png')
        response.end(image)
      } catch {
        response.statusCode = 404
        response.end()
      }
    })
  },
}

export default defineConfig({
  plugins: [react(), generatedSprites],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/events': { target: 'ws://127.0.0.1:8787', ws: true } },
  },
})
