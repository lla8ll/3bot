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
    {source:'/goals',destination:'https://objectives.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/goals/',destination:'https://objectives.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/MyID',destination:'https://mycard.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/MyID/',destination:'https://mycard.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/MyID/:path*',destination:'https://mycard.3bot.dev/:path*',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/family',destination:'https://family.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/family/',destination:'https://family.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/family/:path*',destination:'https://family.3bot.dev/:path*',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/objectives',destination:'https://objectives.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/objectives/',destination:'https://objectives.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/objectives/:path*',destination:'https://objectives.3bot.dev/:path*',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/markabati',destination:'https://markabati.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/markabati/',destination:'https://markabati.3bot.dev/',permanent:true,has:[{type:'host',value:'3bot.dev'}]},
    {source:'/markabati/:path*',destination:'https://markabati.3bot.dev/:path*',permanent:true,has:[{type:'host',value:'3bot.dev'}]}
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

test('app paths permanently redirect to their subdomains on the main host only', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const host=[{type:'host',value:'3bot.dev'}];
  const moves=[
    ['/goals','https://objectives.3bot.dev/'],
    ['/goals/','https://objectives.3bot.dev/'],
    ['/MyID','https://mycard.3bot.dev/'],
    ['/MyID/','https://mycard.3bot.dev/'],
    ['/MyID/:path*','https://mycard.3bot.dev/:path*'],
    ['/family','https://family.3bot.dev/'],
    ['/family/','https://family.3bot.dev/'],
    ['/family/:path*','https://family.3bot.dev/:path*'],
    ['/objectives','https://objectives.3bot.dev/'],
    ['/objectives/','https://objectives.3bot.dev/'],
    ['/objectives/:path*','https://objectives.3bot.dev/:path*'],
    ['/markabati','https://markabati.3bot.dev/'],
    ['/markabati/','https://markabati.3bot.dev/'],
    ['/markabati/:path*','https://markabati.3bot.dev/:path*']
  ];
  for (const [source,destination] of moves) {
    assert.deepEqual(config.redirects.find(x=>x.source===source), {source,destination,permanent:true,has:host});
  }
});

test('app subdomains keep their scoped headers by host', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
  const globalIndex=config.headers.findIndex(h=>h.source==='/(.*)');
  const card=config.headers.find(h=>h.has?.some(x=>x.type==='host'&&x.value==='mycard.3bot.dev'));
  assert.ok(card, 'missing the mycard host header rule');
  assert.ok(config.headers.indexOf(card)>globalIndex);
  const cardHeaders=Object.fromEntries(card.headers.map(h=>[h.key,h.value]));
  assert.match(cardHeaders['Content-Security-Policy'], /img-src 'self' data: blob:/);
  const vehicles=config.headers.find(h=>h.has?.some(x=>x.type==='host'&&x.value==='markabati.3bot.dev'));
  assert.ok(vehicles, 'missing the markabati host header rule');
  assert.ok(config.headers.indexOf(vehicles)>globalIndex);
  const vehicleHeaders=Object.fromEntries(vehicles.headers.map(h=>[h.key,h.value]));
  assert.match(vehicleHeaders['Content-Security-Policy'], /tile\.openstreetmap\.org/);
  assert.equal(vehicleHeaders['Permissions-Policy'], 'geolocation=(self), microphone=(), camera=()');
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
