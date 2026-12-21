import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from 'node:fs'
import { join, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
const release = join('release', 'pilot-' + Date.now())
const kit = join(release, 'Mindloom-Pilot')
mkdirSync(kit, { recursive: true })
for (const f of [
  'START-HERE.md',
  'FACILITATOR.md',
  'INVITATIONS.md',
  'ANALYSIS.md',
  'REPORT.md',
  'observations.csv',
  'sessions.csv',
  'serve.mjs',
  'Start Mindloom.cmd',
]) {
  if (
    f.endsWith('.csv') &&
    readFileSync(join('pilot-kit', f), 'utf8').trim().includes('\n')
  )
    throw Error('Only blank templates may be packaged')
  cpSync(join('pilot-kit', f), join(kit, f))
}
const names = []
for (const f of readdirSync('dist', { withFileTypes: true, recursive: true })) {
  if (!f.isFile()) continue
  const path = join(f.parentPath, f.name)
  const name = path.slice(5).split(sep).join('/')
  if (
    !/^(assets\/[\w.-]+\.(js|css|png|woff2|svg)|adventure-assets\/world-ground-v1.png|mascots\/LICENSE.page-mascot|index.html|sw.js|manifest.webmanifest|mark.svg)$/.test(
      name,
    )
  )
    throw Error('Unexpected asset ' + name)
  cpSync(path, join(kit, 'app', name))
  names.push(name)
}
writeFileSync(join(kit, 'assets.json'), JSON.stringify(names))
if (process.platform !== 'win32') console.log('Kit ready in ' + kit)
else {
  for (const [directory, name] of [
    [kit, 'Mindloom-Pilot.zip'],
    [join(kit, 'app'), 'Mindloom-Web.zip'],
  ]) {
    execFileSync('tar.exe', [
      '-a',
      '-cf',
      join('release', name),
      '-C',
      directory,
      '.',
    ])
  }
  console.log('Deployment and facilitator ZIPs built from ' + kit)
}
