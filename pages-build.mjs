import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
const base = '/Mindloom/'
const dir = 'dist'
await build({
  base,
  plugins: [
    {
      name: 'mindloom-pages',
      enforce: 'pre',
      transform(code, id) {
        if (!/src\/(main|Review|Research)\.jsx$/.test(id)) return
        return code
          .replaceAll('href="/', 'href="' + base)
          .replace(".register('/sw.js')", ".register('" + base + "sw.js')")
          .replace(
            'if (!intent) {',
            "if (!intent) throw Error('Local coach unavailable on static hosting'); if (!intent) {",
          )
      },
    },
  ],
})
function update(name, fn) {
  const path = dir + '/' + name
  writeFileSync(path, fn(readFileSync(path, 'utf8')))
}
update('manifest.webmanifest', (s) => s.replaceAll('"/', '"' + base))
update('sw.js', (s) =>
  s
    .replace(
      'const assets=',
      "const prefix='" + base.slice(0, -1) + "'\nconst assets=",
    )
    .replace('\nconst version=', '.map(path=>prefix+path)\nconst version=')
    .replace(
      "url.pathname==='/'?'/index.html'",
      "url.pathname===prefix+'/'?prefix+'/index.html'",
    ),
)
writeFileSync(dir + '/.nojekyll', '')
