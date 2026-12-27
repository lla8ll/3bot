import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { androidData, documented, refresh, sync } from '../scripts/sync.mjs';

const app = {slug:'rafeqi',repoUrl:'https://github.com/lla8ll/rafeqi',siteUrl:'https://rafeqi.3bot.dev',icon:'/icons/example.webp'};
const manifest = {host:'rafeqi.vercel.app',appVersionName:'1.2.3'};
const release = {tag_name:'v1.2.3',draft:false,prerelease:false,published_at:'2026-09-05T10:01:00Z',
  assets:['release.apk','bundle.aab'].map(name => ({name,state:'uploaded',size:3,
    browser_download_url:app.repoUrl + '/releases/download/v1.2.3/' + name}))};
const readme = '## الأقسام والمزايا\n**المطبخ** **أماكني** **أجندتي** **حساباتي** **عاداتي** **مناسباتي** **<script>**\n## التعليمات\n**السفر**';

test('feature scope and allowlist', () => {
  assert.deepEqual(documented('rafeqi',readme),['أجندتي','المطبخ','أماكني','حساباتي','عاداتي','مناسباتي']);
  assert.throws(() => documented('rafeqi','## broken'));
});
test('3bot-notes feature rules keep the reviewed labels', () => {
  const notesReadme = '## الميزات\n**حفظ تلقائي فوري** **بحث فوري** **تثبيت** **Recently Deleted** **Web Share API** **نقل الدفتر بين الأجهزة**';
  assert.deepEqual(documented('3bot-notes',notesReadme),
    ['حفظ تلقائي فوري','بحث فوري','تثبيت الملاحظات','استعادة الملاحظات المحذوفة','مشاركة الملاحظات','نقل الدفتر بين الأجهزة']);
});
test('all reviewed Rafeqi sections and nested tabs appear only when documented', () => {
  const standalone = ['سكينة','سيرتي','حقوقي','أدواتي','فواتيري','كلماتي','مواقيتي','اشتراكاتي','مهامي','أذكاري','صحتي','تركيزي','ديوني وأقساطي','صدقاتي وزكاتي','بيتي وصيانتي','أمنياتي','أهدافي','عائلتي','تجهيزاتي','مشاهداتي'];
  const nested = [['وصفاتي','وصفاتي (داخل المطبخ)'],['أدويتي','أدويتي (داخل صحتي)'],['قياساتي','قياساتي (داخل صحتي)'],['ملفي الصحي','ملفي الصحي (داخل صحتي)'],['مواعيدي الطبية','مواعيدي الطبية (داخل صحتي)'],['نومي ومزاجي','نومي ومزاجي (داخل صحتي)']];
  const featureDoc = '## الأقسام والمزايا\n'+standalone.map(x=>'**'+x+'**').join(' ')+ ' '+nested.map(([key])=>'«'+key+'»').join(' ')+' **<script>**\n## المستقبل\n**سفر افتراضي**';
  const features = documented('rafeqi',featureDoc);
  for (const label of standalone.concat(nested.map(x=>x[1]))) assert.ok(features.includes(label), label);
  assert.ok(!features.includes('سفر افتراضي'));
  assert.ok(!features.includes('<script>'));
});

test('no fabricated links for missing, debug or mismatched assets', () => {
  for (const change of [{assets:[]},{tag_name:'v1.2.2'},{assets:[{name:'debug.apk',state:'uploaded',size:1}]}]) {
    const a = androidData(app,manifest,{...release,...change});
    assert.deepEqual([a.apk,a.aab,a.publishedAt],[null,null,null]);
  }
});
test('Bubblewrap appVersion field is accepted when appVersionName is absent', () => {
  const a = androidData(app,{host:'rafeqi.vercel.app',appVersion:'1.2.3'},release);
  assert.equal(a.version,'v1.2.3');
  assert.equal(a.apk,release.assets[0].browser_download_url);
  assert.throws(() => androidData(app,{host:'rafeqi.vercel.app',appVersionName:'1.2.3',appVersion:'9.9.9'},release));
  assert.throws(() => androidData(app,{host:'rafeqi.vercel.app'},release));
});
test('reject invalid asset origins, ambiguous files and preview releases', () => {
  const bad = {...release.assets[0],browser_download_url:'https://example.org/test.apk'};
  for (const change of [{assets:[bad]},{assets:release.assets.concat(release.assets)},{draft:true},{prerelease:true}])
    assert.throws(() => androidData(app,manifest,{...release,...change}));
});
test('check, atomic write, platform separation and idempotence', async t => {
  const dir = await mkdtemp(join(tmpdir(),'3bot-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const path = join(dir,'apps.json');
  const original = JSON.stringify({site:{name:'3bot'},apps:[app]});
  await writeFile(path,original);
  const sha='a'.repeat(40);
  const fixture = {
    'commits?per_page=1':[{sha,commit:{committer:{date:'2026-12-22T00:00:00Z'}}}],
    ['contents/package.json?ref='+sha]:'{"version":"2.15.0"}',
    ['contents/README.md?ref='+sha]:readme,
    ['contents/twa-manifest.json?ref='+sha]:JSON.stringify(manifest),
    'releases/latest':release
  };
  const get = (_,key) => fixture[key];
  assert.deepEqual(await sync(path,get),['rafeqi']);
  assert.equal(await readFile(path,'utf8'),original);
  await sync(path,get,true);
  const updated = await readFile(path,'utf8');
  const [a] = JSON.parse(updated).apps;
  assert.deepEqual([a.version,a.android.version,a.updatedAt,a.android.publishedAt,a.icon],
    ['v2.15.0','v1.2.3','2026-12-22','2026-09-05',app.icon]);
  assert.equal(a.android.apk,release.assets[0].browser_download_url);
  assert.equal(a.android.aab,release.assets[1].browser_download_url);
  assert.match(a.description,/حساباتي.*عاداتي.*مناسباتي/);
  assert.deepEqual(await sync(path,get,true),[]);
  await assert.rejects(sync(path,()=>{throw Error('offline')},true));
  fixture['contents/package.json?ref='+sha]='{"version":"bad"}';
  await assert.rejects(sync(path,get,true));
  assert.equal(await readFile(path,'utf8'),updated);
});

test('GitHub API sends token only to the expected HTTPS endpoint', async t => {
  const previous = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token-not-a-secret';
  t.after(() => previous === undefined ? delete process.env.GITHUB_TOKEN : process.env.GITHUB_TOKEN = previous);
  const sha = 'a'.repeat(40);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({url, options});
    const path = url.split('/rafeqi/')[1];
    const body = {
      'commits?per_page=1': JSON.stringify([{sha,commit:{committer:{date:'2026-12-22T00:00:00Z'}}}]),
      ['contents/package.json?ref='+sha]: '{"version":"1.2.3"}',
      ['contents/README.md?ref='+sha]: readme,
      ['contents/twa-manifest.json?ref='+sha]: JSON.stringify(manifest),
      'releases/latest': JSON.stringify(release)
    }[path];
    return new Response(body, {status: 200});
  });
  const refreshed = await refresh(app);
  assert.equal(refreshed.version,'v1.2.3');
  assert.equal(requests.length,5);
  for (const {url,options} of requests) {
    assert.equal(new URL(url).origin,'https://api.github.com');
    assert.match(new URL(url).pathname,/^\/repos\/lla8ll\/rafeqi\//);
    assert.equal(new Headers(options.headers).get('authorization'),'Bearer test-token-not-a-secret');
    assert.equal(options.redirect,'error');
  }
});

test('GitHub 403 identifies request and safe rate-limit diagnostics, without leaking token or body', async t => {
  const previous = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token-not-a-secret';
  t.after(() => previous === undefined ? delete process.env.GITHUB_TOKEN : process.env.GITHUB_TOKEN = previous);
  t.mock.method(globalThis, 'fetch', async () => new Response('untrusted token test-token-not-a-secret', {
    status:403, headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':'1798140105','retry-after':'60'}
  }));
  await assert.rejects(refresh(app), error => {
    assert.match(error.message,/rafeqi: HTTP 403/);
    assert.match(error.message,/commits\?per_page=1/);
    assert.match(error.message,/remaining=0/);
    assert.match(error.message,/reset=1798140105/);
    assert.match(error.message,/retry-after=60/);
    assert.doesNotMatch(error.message,/test-token-not-a-secret|untrusted/);
    return true;
  });
});

test('GitHub API remains usable without a token for local read-only checks', async t => {
  const previous = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;
  t.after(() => previous === undefined ? delete process.env.GITHUB_TOKEN : process.env.GITHUB_TOKEN = previous);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url,options) => {
    requests.push(options);
    return new Response('',{status:403});
  });
  await assert.rejects(refresh(app), /rafeqi: HTTP 403/);
  assert.equal(requests.length,1);
  assert.equal(new Headers(requests[0].headers).has('authorization'),false);
});

test('3bot-salary feature rules and web-only refresh skip Android sources', async () => {
  const salaryReadme = '## الميزات\n**إعدادات الراتب** **الالتزامات الشهرية** **الديون والأقساط** **المصاريف اليومية** **الحساب التلقائي الفوري** **بدء شهر جديد**';
  assert.deepEqual(documented('3bot-salary', salaryReadme),
    ['إعدادات الراتب','الالتزامات الشهرية','الديون والأقساط','المصاريف اليومية','الحساب التلقائي الفوري','بدء شهر جديد']);
  const sha = 'b'.repeat(40);
  const salaryApp = {slug:'3bot-salary',repoUrl:'https://github.com/lla8ll/3bot-salary',
    siteUrl:'https://salary.3bot.dev',icon:'/icons/3bot-salary.webp',android:null};
  const fixture = {
    'commits?per_page=1':[{sha,commit:{committer:{date:'2026-12-26T00:00:00Z'}}}],
    ['contents/package.json?ref='+sha]:'{"version":"1.0.0"}',
    ['contents/README.md?ref='+sha]:salaryReadme
  };
  const refreshed = await refresh(salaryApp, (_,key) => {
    assert.ok(key in fixture, 'unexpected fetch ' + key);
    return fixture[key];
  });
  assert.equal(refreshed.version,'v1.0.0');
  assert.equal(refreshed.android,null);
  assert.equal(refreshed.updatedAt,'2026-12-26');
});

test('Salary refresh recognizes a published TWA on its canonical domain and keeps reviewed backup feature', async () => {
  const app = {slug:'3bot-salary',repoUrl:'https://github.com/lla8ll/3bot-salary',siteUrl:'https://salary.3bot.dev',android:{version:'v1.1.0'}};
  const sha='c'.repeat(40), repo=app.repoUrl;
  const fixture={
    'commits?per_page=1':[{sha,commit:{committer:{date:'2026-12-27T00:00:00Z'}}}],
    ['contents/package.json?ref='+sha]:'{"version":"1.1.0"}',
    ['contents/README.md?ref='+sha]:'## الميزات\n**إعدادات الراتب** **الالتزامات الشهرية** **الديون والأقساط** **المصاريف اليومية** **الحساب التلقائي الفوري** **بدء شهر جديد** **النسخ الاحتياطي ونقل البيانات**',
    ['contents/twa-manifest.json?ref='+sha]:JSON.stringify({host:'salary.3bot.dev',appVersion:'1.1.0'}),
    'releases/latest':{tag_name:'v1.1.0',draft:false,prerelease:false,published_at:'2026-12-27T18:25:00Z',assets:['3bot-Salary-v1.1.0.apk','3bot-Salary-v1.1.0.aab'].map(name=>({name,state:'uploaded',size:100,browser_download_url:repo+'/releases/download/v1.1.0/'+name}))}
  };
  const next=await refresh(app,(_,path)=>fixture[path]);
  assert.equal(next.android.apk,repo+'/releases/download/v1.1.0/3bot-Salary-v1.1.0.apk');
  assert.equal(next.android.aab,repo+'/releases/download/v1.1.0/3bot-Salary-v1.1.0.aab');
  assert.ok(next.features.includes('النسخ الاحتياطي ونقل البيانات'));
});
