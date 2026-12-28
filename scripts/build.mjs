import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog, jsonLdText } from './catalog-security.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'src/data/apps.json'), 'utf8'));
validateCatalog(data);
const { site, apps } = data;
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });
// Keep a complete static download page for offline use and GitHub outages.
const template = readFileSync(join(root,'public/android/index.html'),'utf8');
let totalBytes = 0;
const androidPage = template.replace(/<(?:article|aside) data-app="([^"]+)"[\s\S]*?<\/(?:article|aside)>/g, (card, slug) => {
  const item = apps.find(a => a.slug === slug)?.android;
  if (!item?.apk || !Number.isSafeInteger(item.apkBytes) || item.apkBytes <= 0)
    throw new Error('Missing APK metadata: ' + slug);
  totalBytes += item.apkBytes;
  return card.replace('{{url}}',item.apk).replace('{{version}}',item.version)
    .replace('{{name}}',item.apk.split('/').pop()).replace('{{bytes}}',String(item.apkBytes))
    .replace('{{size}}',(item.apkBytes / 1048576).toFixed(2));
});
writeFileSync(join(dist,'android/index.html'), androidPage.replace('{{total}}',
  (totalBytes / 1048576).toLocaleString('ar-SA-u-nu-arab',{minimumFractionDigits:2,maximumFractionDigits:2})));
const accentCSS = apps.map(a => `.accent-${a.slug}{--accent:${a.accentColor}}`).join('\n');
writeFileSync(join(dist, 'styles.css'), readFileSync(join(root,'public/styles.css'),'utf8')+'\n'+accentCSS+'\n');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ext = 'rel="noopener" target="_blank"';
function layout({ title, description, path, body, ogImage = '/og-image.jpg', ogWidth = 1200, ogHeight = 630, jsonLd = null }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${site.url}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${site.url}${path}">
<meta property="og:image" content="${site.url}${ogImage}">
<meta property="og:image:width" content="${ogWidth}">
<meta property="og:image:height" content="${ogHeight}">
<meta name="twitter:card" content="${ogWidth === ogHeight ? 'summary' : 'summary_large_image'}">
<meta name="theme-color" content="#07112E">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/icons/favicon-32.png" sizes="32x32">
<link rel="icon" type="image/png" href="/icons/favicon-16.png" sizes="16x16">
<link rel="apple-touch-icon" href="/icons/icon-180.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/styles.css">
${jsonLd ? `<script type="application/ld+json">${jsonLdText(jsonLd)}</script>` : ''}
</head>
<body>
<a class="skip-link" href="#main">تخطي إلى المحتوى الرئيسي</a>
<header class="topbar">
  <a class="brand" href="/"><img src="/icons/brand-logo.webp" alt="شعار ${esc(site.name)}" width="384" height="384"></a>
  <nav aria-label="التنقل الرئيسي">
    <a href="/#apps">التطبيقات</a>
    <a href="/android/">تحميل أندرويد</a>
    <a href="/about/">عن 3bot AI</a>
    <a href="${esc(site.github)}" ${ext}>GitHub</a>
    <a href="mailto:${esc(site.email)}">تواصل</a>
    <button id="themeToggle" type="button" aria-label="الوضع الفاتح" aria-pressed="false" title="تبديل الوضع الفاتح والداكن">◐</button>
  </nav>
</header>
<main id="main" tabindex="-1">${body}</main>
<footer>
  <p>© 2026 عبدالله عياش – 3bot AI</p>
  <nav aria-label="روابط التطبيقات والخصوصية">${apps.map(a => `<a href="/apps/${a.slug}/">${esc(a.nameAr)}</a>`).join('')}<a href="/privacy/">الخصوصية</a></nav>
</footer>
<script src="/app.js" defer></script>
</body>
</html>`;
}
function versions(a) {
  return `<div><span class="badge">الويب <bdi>${esc(a.version ?? 'غير معلن')}</bdi></span>
    ${a.android ? `<span class="badge">أندرويد <bdi>${esc(a.android.version)}</bdi></span>` : '<span class="badge">تطبيق ويب PWA</span>'}</div>`;
}

function appLabel(a, label) {
  return 'aria-label="' + esc(label + ' — ' + a.nameAr) + '"';
}
// لا نكرر الاسم الإنجليزي بجانب العربي إن تطابقا (مثل 3bot-notes)
const enNameSpan = a => a.nameAr === a.nameEn ? '' : ` <span class="en">${esc(a.nameEn)}</span>`;
const appPageTitle = a => a.nameAr === a.nameEn ? `${a.nameAr} — 3bot AI` : `${a.nameAr} (${a.nameEn}) — 3bot AI`;
function download(a) {
  if (!a.android) return '';
  return a.android.apk
    ? `<a class="btn" href="${esc(a.android.apk)}" ${appLabel(a, "تنزيل APK")} ${ext}>تنزيل APK</a>`
    : `<a class="btn" href="${esc(a.releasesUrl)}" ${appLabel(a, "إصدارات GitHub")} ${ext}>إصدارات GitHub</a>`;
}

const screenshotAlt = {
  rafeqi: 'الصفحة الرئيسية في رفيقي تعرض أقسام يومي ومالي وديني وصحتي وأهدافي ببيانات تجريبية',
  '3bot-blog': 'الصفحة الرئيسية في مدونة 3bot تعرض ترحيب المدونة وبطاقات المنشورات النصية والصور والفيديوهات واستطلاعات الرأي',
  '3bot-notes': 'واجهة 3bot-notes الداكنة لعرض الملاحظات وإدارتها',
  hafizati: 'واجهة حافظتي تعرض بطاقات نصوص تجريبية محفوظة مع أزرار النسخ',
  '3bot-salary': 'واجهة حاسبة الراتب والالتزامات تعرض المبلغ المتبقي ونصيب اليوم وإعدادات الراتب ببيانات تجريبية'
};
function screenshots(a) {
  const alt = screenshotAlt[a.slug];
  return `<h2>لقطات من التطبيق</h2>
  <div class="screenshots">
    <figure>
      <img src="/screenshots/${a.slug}-desktop.webp" alt="لقطة سطح مكتب: ${esc(alt)}" width="1280" height="800" loading="lazy" decoding="async">
      <figcaption>على سطح المكتب</figcaption>
    </figure>
    <figure>
      <img src="/screenshots/${a.slug}-mobile.webp" alt="لقطة جوال: ${esc(alt)}" width="780" height="1688" loading="lazy" decoding="async">
      <figcaption>على الجوال</figcaption>
    </figure>
  </div>
  <p class="note">لقطتان حديثتان من الموقع الحي، ملتقطتان في 25 ديسمبر 2026 بحالة فارغة أو بيانات تجريبية، دون أي بيانات شخصية.</p>`;
}

function card(a) {
  return `<article class="card accent-${a.slug}">
  <img class="app-icon" src="${esc(a.icon)}" alt="أيقونة ${esc(a.nameAr)}" width="96" height="96" loading="lazy">
  <h3><a href="/apps/${a.slug}/">${esc(a.nameAr)}</a>${enNameSpan(a)}</h3>
  ${versions(a)}
  <p>${esc(a.description)}</p>
  <ul class="tags">${a.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="actions">
    <a class="btn primary" href="${esc(a.siteUrl)}" ${appLabel(a, "افتح التطبيق")} ${ext}>افتح التطبيق</a>
    <a class="btn" href="/apps/${a.slug}/" ${appLabel(a, "التفاصيل")}>التفاصيل</a>
    <a class="btn" href="${esc(a.repoUrl)}" ${appLabel(a, "GitHub")} ${ext}>GitHub</a>
    ${download(a)}
  </div>
</article>`;
}
const homeBody = `
<section class="hero">
  <img class="hero-cover" src="/3bot-ai-cover.jpg" alt="غلاف 3bot AI — تطبيقات عربية صغيرة وسريعة وتحترم خصوصيتك، مفتوح المصدر برخصة MIT" width="1242" height="699">
  <h1><bdi>3bot AI</bdi></h1>
  <p class="lead">تطبيقات عربية صغيرة وسريعة وتحترم خصوصيتك</p>
  <div class="actions center">
    <a class="btn primary big" href="#apps">استكشف التطبيقات</a>
    <a class="btn big" href="${esc(site.github)}" ${ext}>GitHub</a>
  </div>
</section>
<section id="apps" class="section">
  <h2>تطبيقات 3bot</h2>
  <div class="grid">${apps.map(card).join('')}</div>
  <p class="note">تنزيل APK من إصدارات GitHub؛ التثبيت من خارج المتجر يتطلب سماح جهازك بتثبيت التطبيقات من المتصفح.</p>
</section>
<section class="section">
  <h2>لماذا 3bot AI؟</h2>
  <div class="grid values">
    <article class="card"><h3>عربي أولًا</h3><p>تطبيقات تراعي العربية وتدعم اتجاه RTL حيث ينطبق؛ يدعم 3bot Notes الكتابة بالعربية والإنجليزية.</p></article>
    <article class="card"><h3>خصوصية واضحة</h3><p>رفيقي و3bot-notes وحافظتي وحاسبة الراتب والالتزامات تحفظ بياناتها محليًا أساسًا، مع مزامنة اختيارية في رفيقي. المدونة تعتمد على خادم لحسابات المستخدمين ومحتواهم.</p></article>
    <article class="card"><h3>مفتوح المصدر</h3><p>كل تطبيقات 3bot مفتوحة المصدر بترخيص MIT، والكود على GitHub.</p></article>
  </div>
</section>
<section class="section about-author">
  <h2>عن عبدالله</h2>
  <p>عبدالله عياش يبني مواقع وتطبيقات عربية صغيرة تحت علامة 3bot، تركز على السرعة والخصوصية والعمل دون اتصال.</p>
  <div class="actions center">
    <a class="btn" href="${esc(site.github)}" ${ext}>GitHub ‏lla8ll</a>
    <a class="btn" href="${esc(site.instagram)}" ${ext}>إنستغرام @lla8ll</a>
    <a class="btn" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
  </div>
</section>`;
writeFileSync(join(dist, 'index.html'), layout({
  title: '3bot AI — تطبيقات عربية صغيرة وسريعة وتحترم خصوصيتك',
  description: '3bot AI، الموقع الأم لتطبيقات 3bot: رفيقي ومدونة 3bot و3bot-notes وحافظتي و3bot Salary — تطبيقات عربية مفتوحة المصدر، تختلف طريقة حفظ البيانات باختلاف التطبيق.',
  path: '/', body: homeBody,
  jsonLd: { '@context': 'https://schema.org', '@type': 'Organization', name: site.name, url: site.url, logo: site.url + '/icons/icon-512.png', founder: { '@type': 'Person', name: 'عبدالله عياش' }, sameAs: [site.github, site.instagram] }
}));
apps.forEach((a, i) => {
  const prev = apps[(i - 1 + apps.length) % apps.length];
  const next = apps[(i + 1) % apps.length];
  const body = `
<section class="section app-page accent-${a.slug}">
  <img class="app-icon large" src="${esc(a.icon)}" alt="أيقونة ${esc(a.nameAr)}" width="160" height="160">
  <h1>${esc(a.nameAr)}${enNameSpan(a)}</h1>
  <p class="lead">${esc(a.tagline)}</p>
  ${versions(a)}
  <p class="note">آخر تحديث للمستودع <bdi>${esc(a.updatedAt)}</bdi>
    ${a.android?.publishedAt ? ` · نشر ملفات أندرويد <bdi>${esc(a.android.publishedAt)}</bdi>` : ''}</p>
  <p>${esc(a.description)}</p>
  ${screenshots(a)}
  <h2>الميزات الرئيسية</h2>
  <ul class="features">${a.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
  <ul class="tags">${a.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="actions">
    <a class="btn primary" href="${esc(a.siteUrl)}" ${appLabel(a, "افتح التطبيق")} ${ext}>افتح التطبيق</a>
    <a class="btn" href="${esc(a.repoUrl)}" ${appLabel(a, "المستودع على GitHub")} ${ext}>المستودع على GitHub</a>
    ${download(a)}
    ${a.android?.aab ? `<a class="btn" href="${esc(a.android.aab)}" ${appLabel(a, "حزمة AAB للمتجر")} ${ext}>حزمة AAB للمتجر</a>` : ''}
    ${a.android?.apk ? `<a class="btn" href="${esc(a.releasesUrl)}" ${appLabel(a, "إصدارات GitHub")} ${ext}>إصدارات GitHub</a>` : ''}
    ${a.privacyUrl ? `<a class="btn" href="${esc(a.privacyUrl)}" ${appLabel(a, "تفاصيل خصوصية التطبيق")} ${ext}>تفاصيل خصوصية التطبيق</a>` : ''}
  </div>
  <p class="note">${!a.android ? 'تطبيق ويب PWA قابل للتثبيت من المتصفح؛ لا يوجد إصدار أندرويد منشور بعد.' : a.android.apk ? 'ملف APK للتثبيت المباشر من GitHub. راجع مصدر الملف قبل التثبيت.' : 'لا يوجد ملف APK مطابق في أحدث إصدار مستقر.'}</p>
  <nav class="pager" aria-label="التنقل بين التطبيقات">
    <a href="/apps/${prev.slug}/">→ السابق: ${esc(prev.nameAr)}</a>
    <a href="/#apps">كل التطبيقات</a>
    <a href="/apps/${next.slug}/">التالي: ${esc(next.nameAr)} ←</a>
  </nav>
</section>`;
  mkdirSync(join(dist, 'apps', a.slug), { recursive: true });
  writeFileSync(join(dist, 'apps', a.slug, 'index.html'), layout({
    title: appPageTitle(a),
    description: a.description, path: `/apps/${a.slug}/`, body, ogImage: `/icons/${a.slug}-512.png`, ogWidth: 512, ogHeight: 512,
    jsonLd: { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.nameEn, ...(a.nameAr === a.nameEn ? {} : { alternateName: a.nameAr }), applicationCategory: 'WebApplication', operatingSystem: a.android ? 'Web, Android' : 'Web', url: a.siteUrl, description: a.description, author: { '@type': 'Person', name: 'عبدالله عياش' } }
  }));
});
mkdirSync(join(dist, 'about'), { recursive: true });
writeFileSync(join(dist, 'about/index.html'), layout({
  title: 'عن 3bot AI', description: 'قصة موقع 3bot AI وتطبيقاته وقالب أيقوناتها: تطبيقات عربية صغيرة وسريعة وتحترم الخصوصية.',
  path: '/about/', body: `<section class="section prose">
  <h1>عن 3bot AI</h1>
  <p>3bot AI الموقع الأم لعلامة 3bot؛ وهي علامة عبدالله عياش التي تنحدر منها تطبيقاته العربية الصغيرة: رفيقي، مدونة 3bot، 3bot-notes، حافظتي، و3bot Salary. تختلف طريقة حفظ البيانات حسب التطبيق: رفيقي و3bot-notes وحافظتي و3bot Salary محلية أولًا، والمزامنة في رفيقي اختيارية. المدونة تعتمد على خادم لحسابات المستخدمين ومحتواهم.</p>
  <p>هوية 3bot: الرقم «3» مرسوم كشبكة عقد وخطوط نيونية بتدرج سماوي إلى ماجنتا، مع «bot AI» بأبيض عريض على كحلي داكن. وأيقونات التطبيقات تتبع قالبًا واحدًا: إطار نيوني متدرج، مجسّم يعبّر عن وظيفة التطبيق، شعار 3bot مدمج، وشارة باسم التطبيق — مع احتفاظ كل تطبيق بلونه الخاص.</p>
  <p>كل المشاريع مفتوحة المصدر بترخيص MIT على <a href="${esc(site.github)}" ${ext}>GitHub</a>، وللتواصل: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
  <div class="grid">${apps.map(card).join('')}</div>
</section>` }));
mkdirSync(join(dist, 'privacy'), { recursive: true });
writeFileSync(join(dist, 'privacy/index.html'), layout({
  title: 'سياسة الخصوصية — 3bot AI', description: 'الموقع الأم 3bot AI لا يجمع بيانات ولا يستخدم تتبعًا أو إعلانات.',
  path: '/privacy/', body: `<section class="section prose">
  <h1>سياسة الخصوصية</h1>
  <p>موقع 3bot AI الأم موقع تعريفي ثابت: لا يطلب حسابًا أو بيانات شخصية، ولا يستخدم ملفات تتبع أو إعلانات أو أدوات تحليلات في كوده. يخزن متصفحك محليًا تفضيل الوضع الفاتح/الداكن ونسخة الصفحات للعمل دون اتصال. قد تعالج الاستضافة معلومات الطلب التقنية لتقديم الموقع.</p>
  <h2>خصوصية كل تطبيق</h2>
  <p>رفيقي و3bot-notes وحافظتي و3bot Salary تحفظ بياناتها محليًا أساسًا، والمزامنة في رفيقي اختيارية. المدونة تعتمد على خادم لحسابات المستخدمين ومحتواهم؛ راجع سياسة كل تطبيق لحدود حفظ البيانات ومشاركتها.</p>
  <ul class="features">${apps.map(a => `<li>${esc(a.nameAr)}: ${a.privacyUrl ? `<a href="${esc(a.privacyUrl)}" ${appLabel(a, "تفاصيل خصوصيته")} ${ext}>تفاصيل خصوصيته</a>` : 'يعمل محليًا على جهازك دون حساب أو خادم.'}</li>`).join('')}</ul>
  <p>للأسئلة: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
</section>` }));
writeFileSync(join(dist, '404.html'), layout({
  title: 'الصفحة غير موجودة — 3bot AI', description: 'هذه الصفحة غير موجودة في موقع 3bot AI.',
  path: '/404', body: `<section class="section prose center">
  <h1>404</h1><p class="lead">هذه الصفحة غير موجودة… لكن تطبيقات 3bot موجودة:</p>
  <div class="grid">${apps.map(card).join('')}</div>
</section>` }));
const urls = ['/', '/about/', '/privacy/', '/android/', ...apps.map(a => `/apps/${a.slug}/`)];
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
console.log('built', urls.length, 'pages');
