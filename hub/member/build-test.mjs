import { build } from 'esbuild'
const here = (f) => new URL(f, import.meta.url).pathname
await build({ entryPoints: [here('member.js')], outfile: process.argv[2], bundle: true, format: 'iife', target: 'es2020', plugins: [{ name: 'shim', setup(b) { b.onResolve({ filter: /^firebase\/auth$/ }, (a) => (a.importer.endsWith('member.js') ? { path: here('shim.js') } : undefined)) } }] })
