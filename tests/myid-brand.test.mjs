import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url));
const txt = p => read(p).toString('utf8');
const name = 'بطاقة 3bot';
test('3bot Card identity is identical in the catalog, page, manifest and share fallback', () => {
  const app = JSON.parse(txt('src/data/apps.json')).apps.find(a => a.slug === 'myid');
  const html = txt('public/MyID/index.html');
  const manifest = JSON.parse(txt('public/MyID/manifest.webmanifest'));
  const js = txt('public/MyID/app.js');
  assert.equal(app.nameAr, name);
  assert.equal(app.nameEn, name);
  assert.equal(manifest.name, name);
  assert.equal(manifest.short_name, name);
  assert.equal(manifest.start_url, '/MyID/');
  assert.equal(manifest.scope, '/MyID/');
  assert.ok(html.includes('<title>'+name+'</title>'));
  assert.ok(html.includes('class="brand-title">'+name+'</span>'));
  assert.ok(js.includes('title:"'+name+'"'));
  assert.ok(js.includes('s.name||"'+name+'"'));
  assert.ok(js.includes('LS_KEY="myid-card-v1"'));
  assert.ok(js.includes('BASE="https://3bot.dev/MyID"'));
  for(const content of [html,js,JSON.stringify(manifest),JSON.stringify(app)])
    assert.doesNotMatch(content,/بطاقة\s+التواصل/);
});
test('approved cover is shared with the main site and catalog icons match application icons', () => {
  for(const p of ['docs/3bot-ai-cover.jpg','public/MyID/banner.jpg']) 
    assert.deepEqual(read(p),read('public/3bot-ai-cover.jpg'));
  for(const size of [192,512]){
    const icon = read('public/MyID/icon-'+size+'.png');
    assert.deepEqual(icon,read('public/icons/myid-'+size+'.png'));
    assert.deepEqual([icon.readUInt32BE(16),icon.readUInt32BE(20)],[size,size]);
  }
  const apple = read('public/MyID/apple-touch-icon.png');
  assert.deepEqual([apple.readUInt32BE(16),apple.readUInt32BE(20)],[180,180]);
  assert.match(txt('public/MyID/index.html'), /width="2688" height="1512"/);
});
