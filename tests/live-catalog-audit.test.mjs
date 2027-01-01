// One-off production audit. Keep this file on the audit branch only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const origin='https://3bot.dev';
const catalog=JSON.parse(readFileSync('src/data/apps.json','utf8'));
const pages=['/','/android/','/about/','/privacy/',...catalog.apps.filter(a=>a.published).map(a=>'/apps/'+a.slug+'/')];
const owned=new Set(['3bot.dev','blog.3bot.dev','notes.3bot.dev','hafizati.3bot.dev','salary.3bot.dev','rafeqi.3bot.dev','hq.3bot.dev']);
const allowed=new Set([...owned,'github.com','aftv.news','go.aftvnews.com','www.instagram.com','instagram.com']);
const knownApks=new Set(catalog.apps.map(a=>a.android?.apk).filter(Boolean));
const sha=b=>createHash('sha256').update(b).digest('hex');
const entries=new Map();
const issues=[];
const deferred=[];
const report=[];
function add(raw,base,kind){
  if(!raw||raw.startsWith('#'))return;
  let u;
  try{u=new URL(raw.replace(/&amp;/g,'&'),base)}catch{return}
  if(u.protocol!=='https:'&&u.protocol!=='http:')return;
  if(u.hostname==='localhost'||u.hostname==='127.0.0.1'){issues.push('local link '+u.href);return}
  if(!allowed.has(u.hostname)){deferred.push({url:u.origin+u.pathname,reason:'unreviewed external host'});return}
  if(u.username||u.password||u.search){deferred.push({url:u.origin+u.pathname,reason:'query or credentials omitted'});return}
  u.hash='';
  const k=u.href;
  if(!entries.has(k)||kind==='asset')entries.set(k,kind);
}
async function get(url){
  let u=new URL(url);
  for(let i=0;i<7;i++){
    if(knownApks.has(u.href)||/^https:\/\/github\.com\/lla8ll\/3bot-player\/releases\/download\/v[0-9.]+\/3bot-player-v[0-9.]+\.apk$/.test(u.href))return {status:302,final:u.href,apk:true};
    if(!allowed.has(u.hostname)||u.protocol!=='https:')return {status:0,final:u.origin+u.pathname,externalRedirect:true};
    const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'3BOT-public-release-audit/1.0'}});
    if([301,302,303,307,308].includes(r.status)&&r.headers.get('location')){await r.body?.cancel();u=new URL(r.headers.get('location'),u);continue}
    return {status:r.status,final:u.href,bytes:Buffer.from(await r.arrayBuffer()),type:r.headers.get('content-type')||''};
  }
  throw Error('redirect limit');
}
test('public catalog pages, actual links, assets and approved icon bytes',{timeout:190000},async()=>{
  for(const p of pages){
    const url=origin+p;
    const r=await get(url);
    assert.equal(r.status,200,url);
    assert.match(r.type,/text\/html/);
    const html=r.bytes.toString('utf8');
    assert.doesNotMatch(html,/(?:href|src)=["']https?:\/\/localhost/i);
    report.push({url,status:r.status,kind:'catalog page'});
    for(const m of html.matchAll(/\b(href|src|poster)=["']([^"']+)["']/gi))add(m[2],url,m[1]==='href'?'link':'asset');
  }
  for(const p of ['/MyID','/family','/goals','/objectives','/markabati','/android','/player'])add(p,origin,'link');
  for(const a of catalog.apps){add(a.siteUrl,origin,'link');if(a.privacyUrl)add(a.privacyUrl,origin,'link')}
  const queue=[...entries];
  async function worker(){
    for(;;){
      const item=queue.shift();if(!item)return;
      const [url,kind]=item;
      try{
        const r=await get(url);
        const u=new URL(url);
        if(r.apk){report.push({url,kind,status:'published APK target (bytes checked in prior audit)',final:r.final});continue}
        if(r.status<200||r.status>=300||r.externalRedirect){
          const x={url,kind,status:r.status,final:r.final};
          if(owned.has(u.hostname))issues.push(JSON.stringify(x));else deferred.push(x);
          continue;
        }
        let identical=null;
        if(u.hostname==='3bot.dev'&&kind==='asset'){
          const path='dist'+u.pathname;
          if(existsSync(path)){identical=sha(readFileSync(path))===sha(r.bytes);if(!identical)issues.push('asset bytes differ '+u.pathname);}
        }
        const icon=catalog.apps.find(a=>a.icon===u.pathname&&u.hostname==='3bot.dev');
        if(icon){assert.ok(existsSync('dist'+u.pathname));identical=sha(readFileSync('dist'+u.pathname))===sha(r.bytes);assert.equal(identical,true,u.pathname);assert.match(r.type,/image\/webp/)}
        report.push({url,status:r.status,kind,identical,final:r.final});
      }catch(e){const x={url,error:String(e.message)};if(owned.has(new URL(url).hostname))issues.push(JSON.stringify(x));else deferred.push(x)}
    }
  }
  await Promise.all(Array.from({length:6},worker));
  console.log('LIVE_CATALOG_AUDIT '+JSON.stringify({checked:report.length,icons:report.filter(x=>x.identical===true&&catalog.apps.some(a=>x.url===origin+a.icon)).length,report,issues,deferred}));
  assert.deepEqual(issues,[]);
});
