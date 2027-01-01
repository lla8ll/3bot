import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=(path)=>readFileSync('dist/'+path,'utf8');
const catalog=JSON.parse(readFileSync('src/data/apps.json','utf8')).apps.filter(a=>a.published);
const home=read('index.html'), android=read('android/index.html');
test('approved orbital hero and typography are external local assets',()=>{
  assert.match(home,/class="hero-orbit"/);
  assert.match(home,/<h1>تطبيقات عربية<br><span class="gradient">تحترم خصوصيتك<\/span><\/h1>/);
  assert.match(home,/src="\/icons\/orbits.svg"/);
  assert.match(home,/href="\/design.css"/);
  for(const f of ['icons/orbits.svg','fonts/alexandria-700.woff2','fonts/ibm-400.woff2','fonts/manrope-800.woff2','design.css']){
    assert.ok(existsSync('dist/'+f),f);
    assert.ok(read('sw.js').includes(JSON.stringify('/'+f)),f+' offline');
  }
  assert.doesNotMatch(read('icons/orbits.svg'),/<(?:script|foreignObject)\b|\bon\w+=|https?:\/\/(?!www.w3.org\/2000\/svg)/i);
  assert.doesNotMatch(home,/\sstyle="|\son(?:click|load)=/i);
});
test('each signed app has the same canonical detail route and marked independent APK action',()=>{
 for(const a of catalog){
   assert.ok(home.includes('/apps/'+a.slug+'/'));
   if(!a.android?.available)continue;
   const slug=a.repoUrl.split('/').pop();
   const detail=read('apps/'+a.slug+'/index.html');
   for(const html of [home,android,detail]){
     assert.ok(html.includes('data-release-app="'+slug+'"'),slug);
     assert.ok(html.includes(a.android.apk),slug);
     assert.match(html,/data-apk/);
     assert.match(html,/src="\/android\/update.js"/);
   }
 }
});
test('Player is a separate TV download card and never overwrites fixed redirect or 8-app catalog',()=>{
 for(const html of [home,android]){
   assert.match(html,/3BOT Player/);assert.match(html,/Android TV/);assert.match(html,/href="\/player"/);assert.match(html,/7931597/);
   assert.doesNotMatch(html,/اختر ملفًا لبدء التشغيل/);
 }
 assert.ok(existsSync('dist/icons/player-banner.webp'));
 assert.ok(!existsSync('dist/player/index.html'));
 assert.equal(catalog.length,8);
});

test('redesigned text and action palettes retain WCAG AA contrast',()=>{
 const css=readFileSync('public/design.css','utf8');
 const palettes=[css.match(/:root\{([^}]+)\}/)[1],css.match(/html\[data-theme=light\]\{([^}]+)\}/)[1]].map(s=>Object.fromEntries([...s.matchAll(/--([\w-]+):(#(?:[\da-f]{6}|[\da-f]{3}))(?:;|$)/gi)].map(m=>[m[1],m[2]])));
 function lum(hex){const s=hex.slice(1);const rgb=(s.length===3?[...s].map(x=>x+x):s.match(/../g)).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
 function contrast(a,b){return (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)}
 for(const palette of palettes)for(const fg of ['ink','sub','blue','dim'])for(const bg of ['bg','paper'])assert.ok(contrast(palette[fg],palette[bg])>=4.5,`${fg}/${bg} ${contrast(palette[fg],palette[bg])}`);
});

test('catalog and Android list use short Arabic app names, retaining 3BOT Player',()=>{
  for(const html of [home,android]){
    const headings=[...html.matchAll(/<article class="(?:app-card|download-row)[^"]*"[^>]*>[\s\S]*?<h3>(.*?)<\/h3>/g)].map(m=>m[1].replace(/<[^>]*>/g,'').trim());
    assert.deepEqual(headings,catalog.filter(a=>html===home||a.android?.available).map(a=>a.nameAr));
    assert.match(html,/<h2><bdi>3BOT Player<\/bdi><\/h2>/);
  }
});
