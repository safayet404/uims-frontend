// Lists interface text passed to t()/$t() that has no Bangla line in app/locales/bn.js,
// and with --unused the bn.js lines no literal t() call uses (many are looked up
// through variables, e.g. $t(day), so check those by hand). Run: node scripts/check-bn.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../app/', import.meta.url).pathname
const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(vue|js)$/.test(name) && !p.includes('/locales/')) files.push(p)
  }
}
walk(root)

const { default: bn } = await import(join(root, 'locales/bn.js'))
const used = new Map()
const call = /(?:\$t|\bt)\(\s*(['"])((?:\\.|(?!\1).)*)\1/g
for (const file of files) {
  const src = readFileSync(file, 'utf8')
  for (const m of src.matchAll(call)) {
    const key = m[2].replace(/\\(.)/g, '$1')
    if (!used.has(key)) used.set(key, file.replace(root, ''))
  }
}

const missing = [...used].filter(([k]) => !(k in bn))
const unused = Object.keys(bn).filter(k => !used.has(k))
for (const [k, f] of missing) console.log(`missing  ${f}: ${k}`)
if (process.argv.includes('--unused')) for (const k of unused) console.log(`unused   ${k}`)
console.log(`${used.size} texts used, ${missing.length} missing, ${Object.keys(bn).length} Bangla lines`)
process.exitCode = missing.length ? 1 : 0
