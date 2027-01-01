import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCatalog, jsonLdText} from '../scripts/catalog-security.mjs';
const catalog = JSON.parse(readFileSync(new URL('../src/data/apps.json', import.meta.url)));
const reject = (change, field) => {
  const data = structuredClone(catalog);
  change(data);
  assert.throws(() => validateCatalog(data), e=>e.message.includes('Invalid catalog field:')&&e.message.includes(field));
};
test('catalog accepts the eight approved apps and rejects traversal, duplicates and CSS/attribute injection', () => {
  assert.doesNotThrow(() => validateCatalog(catalog));
  reject(d=>d.apps[0].slug='../../outside','slug');
  reject(d=>d.apps[1].slug=d.apps[0].slug,'slug');
  reject(d=>d.apps[0].accentColor='#fff; x: url(https://example.invalid)','accentColor');
  reject(d=>d.apps[0].icon='/icons/x" onerror="alert(1)','icon');
});
test('catalog rejects executable links, lookalike hosts, foreign assets and malformed mail addresses', () => {
  reject(d=>d.apps[0].siteUrl='javascript:alert(1)','siteUrl');
  reject(d=>d.apps[0].privacyUrl='https://blog.3bot.dev.example.invalid/privacy.html','privacyUrl');
  reject(d=>{const a=d.apps.find(x=>x.slug==='blog');a.android.apk='https://example.invalid/test.apk';},'android.apk');
  reject(d=>{const a=d.apps.find(x=>x.slug==='blog');a.android.apk=a.repoUrl+'/releases/download/'+a.android.version+'/debug.apk';},'android.apk');
  reject(d=>d.site.email='a@example.invalid" onclick="alert(1)','site');
});
test('JSON-LD keeps literal script terminators inert and preserves original data', () => {
  const input = {name:'</script><script>alert(1)</script>'};
  const output = jsonLdText(input);
  assert.ok(!output.includes('<'));
  assert.deepEqual(JSON.parse(output),input);
});
test('deployment CSP forbids inline scripts/styles and framing; CI token read-only and checkout not persisted', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const headers=Object.fromEntries(config.headers.find(h=>h.source==='/(.*)').headers.map(h=>[h.key,h.value]));
  assert.match(headers['Content-Security-Policy'],/script-src 'self'; style-src 'self';/);
  assert.doesNotMatch(headers['Content-Security-Policy'],/unsafe-inline|unsafe-eval/);
  assert.match(headers['Content-Security-Policy'],/frame-ancestors 'none'/);
  assert.equal(headers['X-Frame-Options'],'DENY');
  assert.equal(headers['Cross-Origin-Opener-Policy'],'same-origin');
  assert.deepEqual(config.redirects,[
    {source:'/apps/pocket-notes',destination:'/apps/notes/',permanent:true},
    {source:'/apps/pocket-notes/',destination:'/apps/notes/',permanent:true},
    {source:'/icons/pocket-notes.webp',destination:'/icons/notes.webp',permanent:true},
    {source:'/screenshots/pocket-notes-desktop.webp',destination:'/screenshots/notes-desktop.webp',permanent:true},
    {source:'/screenshots/pocket-notes-mobile.webp',destination:'/screenshots/notes-mobile.webp',permanent:true},
    {source:'/goals',destination:'/objectives/',permanent:false},
    {source:'/goals/',destination:'/objectives/',permanent:false},
    {source:'/markabati',destination:'/markabati/',permanent:false}
  ]);
  assert.deepEqual(config.rewrites,[{source:'/player',destination:'/api/player'}]);
  const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
  assert.match(ci,/permissions:\s*contents: read/);
  assert.match(ci,/persist-credentials: false/);
});

test('markabati app gets scoped headers for GPS and map tiles', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const rule = config.headers.find(h => h.source === '/markabati/(.*)');
  assert.ok(rule, 'missing the scoped /markabati header rule');
  assert.ok(config.headers.indexOf(rule) > config.headers.findIndex(h => h.source === '/(.*)'),
    'the scoped rule must come after the global rule: on Vercel the last matching rule wins per header key');
  const headers = Object.fromEntries(rule.headers.map(h => [h.key, h.value]));
  assert.match(headers['Content-Security-Policy'], /tile\.openstreetmap\.org/);
  assert.equal(headers['Permissions-Policy'], 'geolocation=(self), microphone=(), camera=()');
  assert.equal(headers['X-Frame-Options'], 'DENY');
});

test('myid app gets scoped headers for local QR images', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const rule = config.headers.find(h => h.source === '/MyID/(.*)');
  assert.ok(rule, 'missing the scoped /MyID header rule');
  assert.ok(config.headers.indexOf(rule) > config.headers.findIndex(h => h.source === '/(.*)'),
    'the scoped rule must come after the global rule: on Vercel the last matching rule wins per header key');
  const headers = Object.fromEntries(rule.headers.map(h => [h.key, h.value]));
  assert.doesNotMatch(headers['Content-Security-Policy'], /qrserver/);
  assert.equal(headers['X-Frame-Options'], 'DENY');
});

test('legacy goals and slashless GPS route resolve to the canonical app scope', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  for (const source of ['/goals','/goals/']) {
    assert.deepEqual(config.redirects.find(x=>x.source===source), {source,destination:'/objectives/',permanent:false});
  }
  assert.deepEqual(config.redirects.find(x=>x.source==='/markabati'), {source:'/markabati',destination:'/markabati/',permanent:false});
  assert.ok(!config.redirects.some(x=>x.source==='/objectives/'||x.source==='/markabati/'));
});

test('slashless MyID has the same local photo policy as the canonical page', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const exact=config.headers.find(h=>h.source==='/MyID');
  const scoped=config.headers.find(h=>h.source==='/MyID/(.*)');
  assert.ok(exact && scoped);
  assert.ok(config.headers.indexOf(exact)>config.headers.findIndex(h=>h.source==='/(.*)'));
  assert.deepEqual(exact.headers,scoped.headers);
  const headers=Object.fromEntries(exact.headers.map(h=>[h.key,h.value]));
  assert.match(headers['Content-Security-Policy'], /img-src 'self' data: blob:/);
  assert.doesNotMatch(headers['Content-Security-Policy'], /unsafe-inline|unsafe-eval/);
  assert.equal(headers['Permissions-Policy'], 'geolocation=(), microphone=(), camera=()');
});
