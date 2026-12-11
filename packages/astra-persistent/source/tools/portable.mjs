// Bundle the same entry point, textures and fonts into a single offline file.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const { output } = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: 'es2022',
    assetsInlineLimit: Infinity,
    rollupOptions: { input: 'src/main.ts', output: { inlineDynamicImports: true } },
  },
})

const javascript = output.find(part => part.type === 'chunk')?.code
const styles = output.find(part => part.fileName.endsWith('.css'))?.source
if (!javascript || !styles || output.length !== 2) throw new Error('Expected only JavaScript and CSS')

const icon = await readFile('public/mark.svg', 'base64')
const notices = await Promise.all((await readdir('public/licenses')).sort().map(
  name => readFile('public/licenses/' + name, 'utf8'),
))
const html = (await readFile('index.html', 'utf8'))
  .replace('/mark.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + styles + '</style></head>')
  .replace('<script type="module" src="/src/main.ts"></script>', () =>
    '<script type="module">' + javascript.replace(/<\/script/gi, '<\\/script') + '</script>\n' +
    '<script type="text/plain" id="licenses">' + notices.join('\n\n') + '</script>')
if (html.includes('/src/main.ts') || !html.includes('data:image/webp')) throw new Error('Incomplete offline bundle')

await mkdir('release', { recursive: true })
await writeFile('release/SkyRush.html', html)
console.log('Wrote release/SkyRush.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)')
