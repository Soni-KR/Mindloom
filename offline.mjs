import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, sep } from 'node:path'
export function offline() {
  return {
    name: 'mindloom-offline',
    apply: 'build',
    writeBundle({ dir }) {
      const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(
          (e) =>
            e.isFile() &&
            /\.(html|js|css|png|svg|woff2|webmanifest)$/.test(e.name) &&
            e.name !== 'sw.js',
        )
        .map((e) =>
          join(e.parentPath, e.name).slice(dir.length).split(sep).join('/'),
        )
        .sort()
      const hash = createHash('sha256')
      for (const path of paths)
        hash.update(path).update(readFileSync(join(dir, path)))
      const version = 'mindloom-' + hash.digest('hex').slice(0, 16)
      writeFileSync(
        join(dir, 'sw.js'),
        `
const assets=${JSON.stringify(paths)}
const version='${version}'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('mindloom-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin)return
 const path=url.pathname==='/'?'/index.html':url.pathname
 if(!assets.includes(path))return
 e.respondWith(caches.open(version).then(async c=>(await c.match(path))||fetch(e.request)))
})`,
      )
    },
  }
}
