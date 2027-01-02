import { build } from 'esbuild'
await build({ entryPoints: [new URL('member.js', import.meta.url).pathname], outfile: new URL('../public/play/lib/member.js', import.meta.url).pathname, bundle: true, minify: true, format: 'iife', target: 'es2020', logLimit: 5, legalComments: 'none' })
