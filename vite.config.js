import { offline } from './offline.mjs'
import { defineConfig } from 'vite'
import { classify } from './coach.mjs'
function setup(server) {
  server.middlewares.use('/api/coach', async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    if (
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json' ||
      req.headers['sec-fetch-site'] !== 'same-origin'
    ) {
      res.statusCode = 403
      return res.end('{}')
    }
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 1500) throw Error()
      }
      const { question } = JSON.parse(body)
      res.end(JSON.stringify(await classify(question)))
    } catch {
      res.statusCode = 503
      res.end('{}')
    }
  })
}
export default defineConfig({
  plugins: [
    offline(),
    {
      name: 'local-coach',
      configureServer: setup,
      configurePreviewServer: setup,
    },
  ],
})
