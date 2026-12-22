import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { androidData, documented, sync } from '../scripts/sync.mjs';

const app = {slug:'rafeqi',repoUrl:'https://github.com/lla8ll/rafeqi',siteUrl:'https://rafeqi.vercel.app',icon:'/icons/example.webp'};
const manifest = {host:'rafeqi.vercel.app',appVersionName:'1.2.3'};
const release = {tag_name:'v1.2.3',draft:false,prerelease:false,published_at:'2026-09-05T10:01:00Z',
  assets:['release.apk','bundle.aab'].map(name => ({name,state:'uploaded',size:3,
    browser_download_url:app.repoUrl + '/releases/download/v1.2.3/' + name}))};
const readme = '## الأقسام والمزايا\n**المطبخ** **أماكني** **أجندتي** **حساباتي** **عاداتي** **مناسباتي** **<script>**\n## التعليمات\n**السفر**';

test('feature scope and allowlist', () => {
  assert.deepEqual(documented('rafeqi',readme),['أجندتي','المطبخ','أماكني','حساباتي','عاداتي','مناسباتي']);
  assert.throws(() => documented('rafeqi','## broken'));
});
test('no fabricated links for missing, debug or mismatched assets', () => {
  for (const change of [{assets:[]},{tag_name:'v1.2.2'},{assets:[{name:'debug.apk',state:'uploaded',size:1}]}]) {
    const a = androidData(app,manifest,{...release,...change});
    assert.deepEqual([a.apk,a.aab,a.publishedAt],[null,null,null]);
  }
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
