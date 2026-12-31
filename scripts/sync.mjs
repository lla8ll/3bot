import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const catalog = fileURLToPath(new URL('../src/data/apps.json', import.meta.url));
// Only publish reviewed labels. Never forward arbitrary README text to visitors.
const rules = {
  rafeqi: ['الأقسام والمزايا', 'أجندتي', 'المطبخ', 'وثائقي', 'أماكني', 'قراءاتي', 'حساباتي', 'عاداتي', 'مناسباتي', 'مركباتي', 'روابطي', 'السفر', 'المواعيد',
    'الرئيسية', 'سكينة', 'سيرتي', 'حقوقي', 'أدواتي', 'فواتيري', 'كلماتي', 'مواقيتي',
    'اشتراكاتي', 'مهامي', 'أذكاري', 'صحتي', 'تركيزي', 'ديوني وأقساطي', 'صدقاتي وزكاتي',
    'بيتي وصيانتي', 'أمنياتي', 'أهدافي', 'عائلتي', 'تجهيزاتي', 'مشاهداتي', 'حسابي', 'الإعدادات',
    ['وصفاتي', 'وصفاتي (داخل المطبخ)', 'quoted'],
    ['أدويتي', 'أدويتي (داخل صحتي)', 'quoted'], ['قياساتي', 'قياساتي (داخل صحتي)', 'quoted'],
    ['ملفي الصحي', 'ملفي الصحي (داخل صحتي)', 'quoted'], ['مواعيدي الطبية', 'مواعيدي الطبية (داخل صحتي)', 'quoted'],
    ['نومي ومزاجي', 'نومي ومزاجي (داخل صحتي)', 'quoted']],
  '3bot-blog': ['المميزات', 'وسائط متعددة', 'محرّر صور مدمج', 'ردود متفرعة', 'إشارات مرجعية بمجلدات', 'بحث موحد', 'رسائل خاصة', 'مجتمعات', 'حساب محمي', 'التحكم في من يرد', 'هاشتاقات ومنشنات', 'إعجاب', 'إعادة نشر', 'اقتباس', 'إشعارات', 'متابعة', 'كتم وحظر وبلاغ حساب'],
  '3bot-notes': ['الميزات', 'حفظ تلقائي فوري', 'بحث فوري', ['تثبيت', 'تثبيت الملاحظات'], ['Recently Deleted', 'استعادة الملاحظات المحذوفة'], ['Web Share API', 'مشاركة الملاحظات'], 'نقل الدفتر بين الأجهزة', ['تعارض التبويبات', 'معالجة تعارض التبويبات'], 'معاينة قبل الدمج', ['تلف التخزين', 'إنقاذ البيانات عند تلف التخزين'], ['ترحيل محافظ', 'ترحيل محافظ للبيانات']],
  hafizati: ['المميزات', 'إضافة سريعة', 'حفظ عبر المشاركة', 'تصنيف بصري', 'نسخ بضغطة واحدة', 'بحث فوري عربي', 'تثبيت النصوص المهمة', 'وضع داكن وفاتح', ['دون حساب ودون خادم', 'دون حساب أو قاعدة بيانات خارجية'], 'يعمل دون اتصال', 'نسخة احتياطية كاملة بصيغة JSON', 'استيراد ذكي', 'تعديل وحذف آمن', 'عرض كامل', 'حماية من تعارض النوافذ', 'تصدير نص منفرد', 'توافق مع اختصارات آيفون'],
  '3bot-salary': ['الميزات', 'إعدادات الراتب', 'الالتزامات الشهرية', 'الديون والأقساط', 'المصاريف اليومية', 'الحساب التلقائي الفوري', 'بدء شهر جديد', 'النسخ الاحتياطي ونقل البيانات']
};

// Android TWA hosts stay on their published hosts; the public site URLs use 3bot.dev subdomains.
const androidHosts = {
  rafeqi: 'rafeqi.vercel.app',
  '3bot-blog': '3bot-blog.vercel.app',
  '3bot-notes': '3bot-notes.vercel.app',
  hafizati: 'hafizati.vercel.app',
  '3bot-salary': 'salary.3bot.dev'
};

function check(ok, message) {
  if (!ok) throw new Error(message);
}

export function documented(slug, readme) {
  const [heading, ...labels] = rules[slug];
  const section = readme.replaceAll('\r','').split(/^## /m)
    .find(block => block.split('\n')[0].trim().endsWith(heading));
  check(section, slug + ': missing feature section');
  const features = labels.flatMap(rule => {
    const [key, label, mode] = Array.isArray(rule) ? rule : [rule, rule];
    if (mode === 'quoted') return section.includes('«' + key + '»') ? [label] : [];
    return section.includes('**' + key + '**') || section.includes('**' + key + ':**')
      || section.includes('**' + key + ' (') || section.includes('`' + key + '`')
      ? [label] : [];
  });
  check(features.length >= 5, slug + ': review README format');
  return features;
}

function version(value) {
  check(typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value), 'Invalid version');
  return 'v' + value;
}

function day(timestamp) {
  check(typeof timestamp === 'string' && new Date(timestamp).toISOString().replace('.000Z','Z') === timestamp, 'Invalid UTC timestamp');
  return timestamp.slice(0,10);
}

export function androidData(app, manifest, release) {
  check(manifest.appVersionName === undefined || manifest.appVersion === undefined
    || manifest.appVersionName === manifest.appVersion, 'Conflicting Android versions');
  const current = version(manifest.appVersionName ?? manifest.appVersion);
  check(manifest.host === (androidHosts[app.slug] ?? new URL(app.siteUrl).hostname), 'Unexpected Android host');
  const android = { version: current, publishedAt: null, apk: null, aab: null };
  check(release.draft === false && release.prerelease === false && Array.isArray(release.assets), 'Invalid release');
  if (![current, current.slice(1)].includes(release.tag_name)) return android;
  for (const asset of release.assets) {
    const kind = asset.name?.match(/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(apk|aab)$/)?.[1];
    if (!kind || /debug|unsigned/i.test(asset.name) || asset.state !== 'uploaded' || !(asset.size > 0)) continue;
    const expected = app.repoUrl + '/releases/download/' + release.tag_name + '/' + asset.name;
    check(asset.browser_download_url === expected && !android[kind], 'Untrusted or ambiguous asset');
    android[kind] = expected;
    if (kind === 'apk') {
      check(Number.isSafeInteger(asset.size), 'Invalid APK size');
      android.apkBytes = asset.size;
    }
    android.publishedAt = day(release.published_at);
  }
  return android;
}

async function github(slug, path) {
  const raw = path.startsWith('contents/');
  const headers = { Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch('https://api.github.com/repos/lla8ll/' + slug + '/' + path, {
    redirect: 'error', signal: AbortSignal.timeout(15000), headers
  });
  if (response.status === 404 && slug === 'hafizati' && path.startsWith('contents/package.json?')) return null;
  if (!response.ok) {
    // Do not echo response bodies, request headers or credentials to the CI log.
    const rate = [['remaining','x-ratelimit-remaining'], ['reset','x-ratelimit-reset'], ['retry-after','retry-after']]
      .flatMap(([label, key]) => {
        const value = response.headers.get(key);
        return value && /^\d+$/.test(value) ? [label + '=' + value] : [];
      });
    throw new Error(slug + ': HTTP ' + response.status + ' (' + path + ')'
      + (rate.length ? ' [' + rate.join(', ') + ']' : ''));
  }
  return raw ? response.text() : response.json();
}

export async function refresh(app, get = github) {
  const {slug} = app;
  check(Object.hasOwn(rules,slug) && app.repoUrl === 'https://github.com/lla8ll/' + slug, 'Unknown repository');
  const [head] = await get(slug, 'commits?per_page=1');
  check(/^[a-f0-9]{40}$/.test(head.sha), 'Invalid commit');
  const file = name => get(slug,'contents/' + name + '?ref=' + head.sha);
  // Web-only apps (android: null) have no TWA manifest or Android release to read.
  const [pkg, readme, twa, release] = await Promise.all([
    file('package.json'), file('README.md'),
    app.android === null ? null : file('twa-manifest.json'),
    app.android === null ? null : get(slug,'releases/latest')
  ]);
  const features = documented(slug, readme);
  const next = { ...app, features, releasesUrl: app.repoUrl + '/releases',
    updatedAt: day(head.commit.committer.date),
    version: pkg === null && slug === 'hafizati' ? null : version(JSON.parse(pkg).version),
    android: app.android === null ? null : androidData(app, JSON.parse(twa), release) };
  // The manifest may advance before the signed APK finishes uploading.
  if (app.android?.apk && app.android.apkBytes && !next.android?.apk) next.android = app.android;
  if (slug === 'rafeqi') {
    const sections = ['حساباتي','عاداتي','مناسباتي','مهامي','صحتي','مشاهداتي'].filter(x => features.includes(x));
    next.description = 'منظّم حياة يومي عربي يعمل دون اتصال، بمزامنة اختيارية ونسخ احتياطية مشفّرة.'
      + (sections.length ? ' يشمل ' + new Intl.ListFormat('ar').format(sections) + '.' : '');
  }
  return next;
}

export async function sync(path = catalog, get = github, write = false) {
  const original = await readFile(path,'utf8');
  const data = JSON.parse(original);
  // Catalog listings without their own repository (sub-apps such as family
  // and goals, and markabati, hosted by this repo) pass through unchanged.
  const apps = await Promise.all(data.apps.map(async app => {
    if (!app.id) return Object.hasOwn(rules,app.slug) ? refresh(app,get) : app;
    if (!app.android || !app.published) return app;
    const slug=app.repoUrl.split('/').pop();
    check(/^[a-zA-Z0-9-]+$/.test(slug) && app.repoUrl==='https://github.com/lla8ll/'+slug,'Invalid repository');
    const release=await get(slug,'releases/latest');
    const manifest=JSON.parse(await get(slug,'contents/twa-manifest.json'));
    const android=androidData({...app,slug},manifest,release);
    check(android.apk && android.apkBytes,slug+' missing APK');
    if(android.version===app.android.version){
      check(android.apk===app.android.apk && android.apkBytes===app.android.apkBytes,'Release mismatch');
      return app;
    }
    check(android.version.localeCompare(app.android.version,'en',{numeric:true})>0,'Release regression');
    return {...app,android:{...android,available:false,status:'بانتظار مراجعة الإصدار'}};
  }));
  const changed = apps.filter((a,i) => JSON.stringify(a) !== JSON.stringify(data.apps[i])).map(a => a.slug);
  if (write && changed.length) {
    const tmp = path + '.' + randomUUID();
    try {
      await writeFile(tmp, JSON.stringify({...data, apps}, null, 2) + '\n', {flag:'wx'});
      check(await readFile(path,'utf8') === original, 'Catalog changed during sync');
      await rename(tmp,path);
    } finally { await rm(tmp,{force:true}); }
  }
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = process.argv.includes('--write');
  const changed = await sync(catalog, github, write);
  console.log(changed.length ? (write ? 'Updated ' : 'Pending ') + changed.join(', ') : 'Up to date');
  if (!write && changed.length) process.exitCode = 1;
}
