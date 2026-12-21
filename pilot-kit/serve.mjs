import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
const root = new URL('./app/', import.meta.url)
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html',
}
const allowed = JSON.parse(
  readFileSync(new URL('./assets.json', import.meta.url), 'utf8'),
)
const files = new Map(
  allowed.map((name) => ['/' + name, readFileSync(new URL(name, root))]),
)
const port = 5217
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const key = path === '/' ? '/index.html' : path
  if (
    req.headers.host !== '127.0.0.1:' + port ||
    !['GET', 'HEAD'].includes(req.method) ||
    !files.has(key)
  ) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, {
    'Content-Type': types[extname(key)] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  res.end(req.method === 'HEAD' ? undefined : files.get(key))
})
server.listen(port, '127.0.0.1', () =>
  console.log(
    'Volunteer   http://127.0.0.1:5217/?study=1\nReview      http://127.0.0.1:5217/?review=1\nPress Ctrl+C to stop.',
  ),
)
