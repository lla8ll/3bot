import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync('node', ['scripts/build.mjs'], { cwd: root });
test('home page generated with all apps', () => {
  const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
  for (const name of ['رفيقي','مدونة 3bot','Pocket Notes','حافظتي']) assert.ok(html.includes(name), name);
  assert.ok(html.includes('a.8@mail.com'));
});
test('app, about, privacy, 404 pages generated', () => {
  for (const p of ['apps/rafeqi/index.html','apps/3bot-blog/index.html','apps/pocket-notes/index.html','apps/hafizati/index.html','about/index.html','privacy/index.html','404.html','sitemap.xml','robots.txt','manifest.webmanifest','sw.js'])
    assert.ok(existsSync(join(root, 'dist', p)), p);
});

test('static RTL pages show platform versions and only verified downloads', () => {
  const {apps} = JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const home = readFileSync(join(root,'dist/index.html'),'utf8');
  for (const app of apps) {
    const html = readFileSync(join(root,'dist/apps',app.slug,'index.html'),'utf8');
    for (const page of [home,html]) {
      assert.ok(page.includes('dir="rtl"'));
      assert.ok(page.includes('الويب <bdi>' + (app.version ?? 'غير معلن') + '</bdi>'));
      assert.ok(page.includes('أندرويد <bdi>' + app.android.version + '</bdi>'));
      assert.ok(!page.includes('api.github.com'));
      assert.ok(page.includes(app.icon) && page.includes(app.accentColor));
    }
    assert.ok(html.includes(app.updatedAt));
    assert.equal(html.includes('>تنزيل APK<'),Boolean(app.android.apk));
    for (const link of [app.android.apk,app.android.aab].filter(Boolean))
      assert.ok(html.includes('href="' + link + '"'));
    for (const feature of app.features) assert.ok(html.includes(feature));
  }
});

test('family privacy copy distinguishes the server-based blog from local applications', () => {
  const home = readFileSync(join(root,'dist/index.html'),'utf8');
  const about = readFileSync(join(root,'dist/about/index.html'),'utf8');
  const privacy = readFileSync(join(root,'dist/privacy/index.html'),'utf8');
  const hafizati = readFileSync(join(root,'dist/apps/hafizati/index.html'),'utf8');
  assert.ok(home.includes('المدونة تعتمد على خادم'));
  assert.ok(about.includes('المدونة تعتمد على خادم'));
  assert.ok(privacy.includes('المدونة تعتمد على خادم'));
  assert.ok(hafizati.includes('الخصوصية-وحفظ-البيانات'));
  assert.ok(!home.includes('تعمل على جهازك أولًا'));
});

test('shared layout offers keyboard skip link and named landmarks; card links identify the app', () => {
  const home = readFileSync(join(root,'dist/index.html'),'utf8');
  const detail = readFileSync(join(root,'dist/apps/rafeqi/index.html'),'utf8');
  for(const html of [home,detail]) {
    assert.match(html,/class="skip-link" href="#main"/);
    assert.match(html,/<main id="main" tabindex="-1">/);
    assert.match(html,/<nav aria-label="التنقل الرئيسي">/);
    assert.match(html,/<nav aria-label="روابط التطبيقات والخصوصية">/);
    assert.match(html,/id="themeToggle"[^>]*aria-pressed="false"/);
  }
  assert.match(detail,/<nav class="pager" aria-label="التنقل بين التطبيقات">/);
  const {apps} = JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  for (const a of apps) {
    for (const link of ['افتح التطبيق','التفاصيل','GitHub',a.android.apk?'تنزيل APK':'إصدارات GitHub'])
      assert.ok(home.includes('aria-label="'+link+' — '+a.nameAr+'"'),a.slug+' '+link);
  }
});
