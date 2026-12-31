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
  for (const name of ['مدونة 3bot','3bot-notes','حافظتي','حاسبة الراتب والالتزامات','3bot Salary','عائلتي','أهدافي','مركباتي','بطاقة التواصل']) assert.ok(html.includes(name), name);
  assert.ok(html.includes('a.8@mail.com'));
  assert.match(html,/<h1><bdi>3bot AI<\/bdi><\/h1>/);
  assert.match(html,/<title>3bot AI —/);
  assert.match(html,/property="og:site_name" content="3bot AI"/);
});
test('app, about, privacy, 404 pages generated', () => {
  for (const p of ['apps/family/index.html','apps/goals/index.html','apps/markabati/index.html','apps/myid/index.html','apps/3bot-blog/index.html','apps/3bot-notes/index.html','apps/hafizati/index.html','apps/3bot-salary/index.html','about/index.html','privacy/index.html','404.html','sitemap.xml','robots.txt','manifest.webmanifest','sw.js'])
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
      if (app.android) assert.ok(page.includes('أندرويد <bdi>' + app.android.version + '</bdi>'));
      else assert.ok(page.includes('تطبيق ويب PWA'));
      assert.ok(!page.includes('api.github.com'));
      assert.ok(page.includes(app.icon) && page.includes('accent-'+app.slug));
      assert.ok(readFileSync(join(root,'dist/styles.css'),'utf8').includes('.accent-'+app.slug+'{--accent:'+app.accentColor+'}'));
    }
    assert.ok(html.includes(app.updatedAt));
    assert.equal(html.includes('>تنزيل APK<'),Boolean(app.android?.apk));
    if (!app.android) assert.ok(!html.includes('APK') && !html.includes('AAB'), app.slug + ' web-only');
    for (const link of [app.android?.apk,app.android?.aab].filter(Boolean))
      assert.ok(html.includes('href="' + link + '"'));
    for (const feature of app.features) assert.ok(html.includes(feature));
  }
});

test('app page titles and headings do not repeat the name when Arabic and English names match', () => {
  const {apps} = JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const home = readFileSync(join(root,'dist/index.html'),'utf8');
  for (const app of apps) {
    const html = readFileSync(join(root,'dist/apps',app.slug,'index.html'),'utf8');
    const expectedTitle = app.nameAr === app.nameEn
      ? app.nameAr + ' — 3bot AI'
      : app.nameAr + ' (' + app.nameEn + ') — 3bot AI';
    assert.ok(html.includes('<title>' + expectedTitle + '</title>'), app.slug + ' title');
    assert.ok(!html.includes(app.nameAr + ' (' + app.nameAr + ')'), app.slug + ' duplicated title name');
    if (app.nameAr === app.nameEn) {
      assert.ok(html.includes('<h1>' + app.nameAr + '</h1>'), app.slug + ' h1');
      assert.ok(!home.includes('>' + app.nameAr + '</a> <span class="en">' + app.nameEn + '</span>'), app.slug + ' card');
    }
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
  const detail = readFileSync(join(root,'dist/apps/family/index.html'),'utf8');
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
    for (const link of ['افتح التطبيق','التفاصيل','GitHub',...(a.android?[a.android.apk?'تنزيل APK':'إصدارات GitHub']:[])])
      assert.ok(home.includes('aria-label="'+link+' — '+a.nameAr+'"'),a.slug+' '+link);
  }
});

test('header and hero use approved logo and wide cover; visual metadata points to deployed derivatives', () => {
  const home = readFileSync(join(root,'dist/index.html'),'utf8');
  assert.match(home,/<a class="brand" href="\/">\s*<img src="\/icons\/brand-logo\.webp"/);
  const hero = home.match(/<section class="hero">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(hero, 'hero section');
  assert.match(hero,/<img class="hero-cover" src="\/3bot-ai-cover\.jpg" alt="غلاف 3bot AI[^"]+" width="1242" height="699">/);
  assert.doesNotMatch(hero, /class="hero-logo"/);
  const cover = readFileSync(join(root,'dist/3bot-ai-cover.jpg'));
  assert.deepEqual(cover, readFileSync(join(root,'docs/3bot-ai-cover.jpg')), 'approved cover is deployed unchanged');
  assert.equal(cover.subarray(0,2).toString('hex'),'ffd8','JPEG signature');
  assert.match(readFileSync(join(root,'dist/styles.css'),'utf8'),/\.hero-cover\{[^}]*width:min\(960px,100%\);height:auto/);
  assert.match(home,/property="og:image:width" content="1200"/);
  assert.match(home,/property="og:image:height" content="630"/);
  assert.match(home,/name="theme-color" content="#07112E"/);
  assert.match(home,/href="\/icons\/favicon-32\.png"/);
  assert.match(home,/href="\/icons\/icon-180\.png"/);
  assert.ok(!existsSync(join(root,'dist','assets','brand','originals')));
  for (const slug of ['3bot-blog','3bot-notes','hafizati','3bot-salary','family','goals','markabati','myid']) {
    const detail=readFileSync(join(root,'dist/apps',slug,'index.html'),'utf8');
    assert.ok(detail.includes('/icons/'+slug+'-512.png'));
    assert.match(detail,/property="og:image:width" content="512"/);
    assert.match(detail,/name="twitter:card" content="summary"/);
  }
});

test('app pages show current desktop and mobile screenshots with Arabic alt text', () => {
  const {apps} = JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const shotSlugs = ['3bot-blog','3bot-notes','hafizati','3bot-salary'];
  for (const app of apps.filter(a => shotSlugs.includes(a.slug))) {
    const html = readFileSync(join(root,'dist/apps',app.slug,'index.html'),'utf8');
    assert.ok(html.includes('<h2>لقطات من التطبيق</h2>'), app.slug);
    assert.ok(html.includes('لقطتان حديثتان من الموقع الحي'), app.slug);
    for (const [kind, width, height] of [['desktop',1280,800],['mobile',780,1688]]) {
      const src = '/screenshots/' + app.slug + '-' + kind + '.webp';
      const img = html.match(new RegExp('<img src="' + src.replaceAll('/', '\\/') + '" alt="([^"]+)" width="' + width + '" height="' + height + '" loading="lazy"'));
      assert.ok(img, src);
      assert.ok(/[\u0600-\u06FF]/.test(img[1]), src + ' Arabic alt');
      const file = readFileSync(join(root,'dist',src));
      assert.equal(file.subarray(0,4).toString('ascii'),'RIFF',src);
      assert.equal(file.subarray(8,12).toString('ascii'),'WEBP',src);
      assert.ok(file.length > 5000 && file.length < 200000, src + ' size ' + file.length);
    }
  }
  for (const app of apps.filter(a => !shotSlugs.includes(a.slug))) {
    const html = readFileSync(join(root,'dist/apps',app.slug,'index.html'),'utf8');
    assert.ok(!html.includes('<h2>لقطات من التطبيق</h2>'), app.slug + ' has no screenshots section');
  }
  const css = readFileSync(join(root,'dist/styles.css'),'utf8');
  assert.match(css,/\.screenshots\{display:grid;grid-template-columns:2fr 1fr/);
  assert.match(css,/@media\(max-width:640px\)\{\.screenshots\{grid-template-columns:1fr\}\}/);
});

test('Android download page is discoverable, respects CSP, and links only the four intended files', () => {
  const {apps}=JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const salary=apps.find(a=>a.slug==='3bot-salary');
  const page=readFileSync(join(root,'dist/android/index.html'),'utf8');
  const homepage=readFileSync(join(root,'dist/index.html'),'utf8');
  assert.ok(homepage.includes('href="/android/"'));
  assert.ok(readFileSync(join(root,'dist/sitemap.xml'),'utf8').includes('https://3bot.dev/android/'));
  assert.ok(existsSync(join(root,'dist/android/page.css')));
  assert.doesNotMatch(page,/\sstyle=|<style\b/i);
  assert.doesNotMatch(page, /drive\.google|googleusercontent|Google Drive|درايف/i);
  const downloads = [...page.matchAll(/href="([^"]+\.apk)"/g)].map(m => m[1]);
  assert.deepEqual(downloads.sort(), apps.filter(a => a.android).map(a => a.android.apk).sort());
  assert.ok(salary.android?.apk,'Salary requires an official APK before the fourth download card is published');
  assert.ok(page.includes(salary.android.apk));
  assert.ok(page.includes(salary.android.version));
  assert.equal((page.match(/تحميل APK/g)||[]).length,4);
});

test('Hafizati web version is shown as unannounced independently of the Android release', () => {
  const {apps}=JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const app=apps.find(a=>a.slug==='hafizati');
  const detail=readFileSync(join(root,'dist/apps/hafizati/index.html'),'utf8');
  assert.equal(app.version,null);
  assert.ok(detail.includes('الويب <bdi>غير معلن</bdi>'));
  assert.ok(detail.includes('أندرويد <bdi>'+app.android.version+'</bdi>'));
});

test('Notes description reflects its paper and selectable cover, without claiming full Arabic UI', () => {
  const {apps}=JSON.parse(readFileSync(join(root,'src/data/apps.json'),'utf8'));
  const notes=apps.find(a=>a.slug==='3bot-notes');
  assert.equal(notes.tagline,'دفتر ملاحظات كلاسيكي بهوية 3bot');
  assert.match(notes.description,/ورق أصفر مسطّر بغلاف داكن أو فاتح/);
  assert.doesNotMatch(readFileSync(join(root,'dist/index.html'),'utf8'),/واجهات عربية كاملة/);
  assert.match(readFileSync(join(root,'dist/index.html'),'utf8'),/يدعم 3bot Notes الكتابة بالعربية والإنجليزية/);
});

test('the README no longer describes released Salary as web only', () => {
  const readme=readFileSync(join(root,'README.md'),'utf8');
  assert.doesNotMatch(readme,/3bot Salary تطبيق ويب PWA دون إصدار أندرويد بعد/);
  assert.match(readme,/3bot Salary تطبيق ويب PWA وأندرويد TWA مع ملف APK منشور/);
});
