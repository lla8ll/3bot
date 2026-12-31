import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';

const base = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p,base));
const pngSize = p => {
  const data=read(p);
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a',p);
  assert.equal(data.toString('ascii',12,16),'IHDR',p);
  return [data.readUInt32BE(16),data.readUInt32BE(20)];
};

const originals={
  '3bot-ai.png':'66593640cc25aeb5296cc428995dbdb346bbf0dc4b0e39a0a8cd3562d94683ed',
  '3bot.png':'9bf4ff753e89e9c427b08d304ca7d428adc9e0b580130a975768c4776345dd5c',
  'rafeqi.png':'e0171755783d70c5c2273a7618fd8a2f5947ee42624b4d3c92637d187750d344',
  '3bot-blog.png':'cb86ebb0cd1e1b88e5fdd02701aef17717ed9e5efbe1fd2eef55eebc7b9c5cc4',
  '3bot-notes.png':'8fe4933a6d8fc4ed10087ee504ce97253102953034387adb59650364aa94b5c2',
  'hafizati.png':'9e69a3231012c9d438ebcae3b4e3e6e9e095ce856bb037072007be4ce11e7b0a',
  '3bot-salary.jpg':'74f6867e28801ae1c8adabd8d95de4790aa416fa1bf0663689234c3a3f58732e',
  'myid.jpg':'ed493727a97a02d4d768f086a19fb23d7edb2bc5057c46cdeb869e3273829982',
  'references/3bot-logo.png':'bb6d8610a43ea478f7e1422a43a6fd0ccabf0fc71b3b97f0663bc5b0d241d09a'
};

test('approved source originals remain byte-for-byte identical and are not public assets', () => {
  for(const [name,expected] of Object.entries(originals)){
    assert.equal(createHash('sha256').update(read('assets/brand/originals/'+name)).digest('hex'),expected,name);
    assert.ok(!existsSync(new URL('public/assets/brand/originals/'+name,base)));
  }
  assert.ok(!existsSync(new URL('assets/brand/originals/references/3bot-note.png',base)));
  assert.equal(Object.keys(originals).length,9);
});

test('catalog icons are uniquely mapped, optimized WebP derivatives exist and metadata PNG sizes match', () => {
  const {apps}=JSON.parse(read('src/data/apps.json'));
  const accent={'3bot-blog':'#0B98F9','3bot-notes':'#CB16FB',hafizati:'#07F7F9','3bot-salary':'#F5A623',family:'#0FB5A8',goals:'#7C3AED',markabati:'#05C1FB',myid:'#00D8F5'};
  assert.deepEqual(apps.map(a=>a.slug).sort(),Object.keys(accent).sort());
  for(const a of apps){
    assert.equal(a.icon,'/icons/'+a.slug+'.webp');
    assert.equal(a.accentColor,accent[a.slug]);
    const webp=read('public'+a.icon);
    assert.equal(webp.toString('ascii',0,4),'RIFF');
    assert.equal(webp.toString('ascii',8,12),'WEBP');
    assert.ok(webp.length<50000,a.slug);
    for(const size of [192,512])assert.deepEqual(pngSize('public/icons/'+a.slug+'-'+size+'.png'),[size,size]);
  }
  for(const name of ['logo.webp','brand-logo.webp']){
    const webp=read('public/icons/'+name);
    assert.equal(webp.toString('ascii',8,12),'WEBP');
    assert.ok(webp.length<50000,name);
  }
});

test('manifest, parent icon, Apple touch and favicon derivatives advertise their real dimensions', () => {
  const m=JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(m.background_color,'#07112E');
  assert.equal(m.theme_color,'#07112E');
  assert.equal(m.display,'standalone');
  assert.equal(m.short_name,'3bot AI');
  assert.match(m.name,/^3bot AI —/);
  for(const i of m.icons){
    const [w,h]=i.sizes.split('x').map(Number);
    assert.deepEqual(pngSize('public'+i.src),[w,h],i.src);
  }
  assert.equal(m.icons.filter(i=>i.purpose==='maskable').length,1);
  assert.equal(m.icons.find(i=>i.purpose==='maskable').src,'/icons/icon-maskable-512.png');
  assert.deepEqual(pngSize('public/icons/icon-180.png'),[180,180]);
  for(const size of [16,32])assert.deepEqual(pngSize('public/icons/favicon-'+size+'.png'),[size,size]);
  const ico=read('public/favicon.ico');
  assert.equal(ico.readUInt16LE(2),1);
  assert.ok(ico.readUInt16LE(4)>=3);
});
