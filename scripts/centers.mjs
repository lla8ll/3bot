import { buildSync } from 'esbuild'
import { join } from 'node:path'
import { copyFileSync } from 'node:fs'

export function buildCenters({root, stage, apps, write, esc, preview}) {
  const pages = [], assets = []
  for (const [id, dir] of [['family','family'], ['goals','objectives']]) {
    const app = apps.find(a => a.id === id)
    if (!app) continue
    const base = '/' + dir + '/'
    const outdir = join(stage, dir)
    const result = buildSync({
      stdin: {resolveDir:join(root,'src/centers'),loader:'jsx',contents:`
        import { createRoot } from 'react-dom/client'
        import App from './${id}/Center.jsx'
        import './shared.css'
        createRoot(document.getElementById('root')).render(<App/>)
        if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(console.warn)
      `},
      bundle:true, external:['/fonts/*'], jsx:'automatic', minify:true, target:'es2020', outdir,
      entryNames:'app-[hash]', metafile:true, define:{__APP_ID__: JSON.stringify(id)}
    })
    const files = Object.keys(result.metafile.outputs).map(f=>base+f.split(/[\\/]/).pop())
    const icons = [192,512].map(size=>{
      const src = '/icons/'+id+'-'+size+'.png'
      copyFileSync(join(root,'public',src), join(stage,src))
      return {src,sizes:size+'x'+size,type:'image/png'}
    })
    pages.push(base)
    assets.push(...files, ...icons.map(i=>i.src), base+'manifest.webmanifest')
    write(dir+'/manifest.webmanifest', JSON.stringify({
      name:app.nameAr,short_name:app.nameAr,dir:'rtl',lang:'ar',id:base,start_url:base,scope:base,
      display:'standalone',theme_color:app.accentColor,background_color:'#ffffff',icons
    }))
    write(dir+'/index.html', `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(app.nameAr)} | 3bot</title><meta name="description" content="${esc(app.description)}">
${preview?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="canonical" href="${esc(app.siteUrl)}"><meta name="theme-color" content="${app.accentColor}">
<link rel="icon" href="${icons[0].src}"><link rel="apple-touch-icon" href="${icons[0].src}">
<link rel="manifest" href="${base}manifest.webmanifest">
<link rel="stylesheet" href="${files.find(f=>f.endsWith('.css'))}">
<script defer src="${files.find(f=>f.endsWith('.js'))}"></script></head>
<body><div class="surface" id="root"></div><noscript>فعّل جافاسكربت لفتح التطبيق.</noscript></body></html>`)
  }
  return {pages, assets}
}
