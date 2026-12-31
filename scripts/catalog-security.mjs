// Build-time trust boundary: only the reviewed family can produce pages or links.
const sites = {
  '3bot-blog': 'https://blog.3bot.dev',
  '3bot-notes': 'https://notes.3bot.dev',
  hafizati: 'https://hafizati.3bot.dev',
  '3bot-salary': 'https://salary.3bot.dev',
  family: 'https://rafeqi.3bot.dev/apps/family/',
  goals: 'https://rafeqi.3bot.dev/apps/goals/',
  markabati: 'https://3bot.dev/markabati/',
  myid: 'https://3bot.dev/MyID',
};
// The repository each app's code lives in. Family and Goals are sections of
// Rafeqi; Markabati and MyID are hosted by this very repository.
const repos = {
  '3bot-blog': '3bot-blog',
  '3bot-notes': '3bot-notes',
  hafizati: 'hafizati',
  '3bot-salary': '3bot-salary',
  family: 'rafeqi',
  goals: 'rafeqi',
  markabati: '3bot',
  myid: '3bot'
};
// Apps whose privacy page lives on their parent app's site, not at their
// own catalog URL.
const privacySites = {
  family: 'https://rafeqi.3bot.dev',
  goals: 'https://rafeqi.3bot.dev'
};
const check = (ok, field) => { if (!ok) throw Error('Invalid catalog field: ' + field); };
const text = value => typeof value === 'string' && value.length > 0;
const texts = values => Array.isArray(values) && values.every(text);
const version = value => typeof value === 'string' && /^v\d+\.\d+\.\d+$/.test(value);
export function jsonLdText(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}
export function validateCatalog(data) {
  const {site, apps} = data;
  check(site?.url === 'https://3bot.dev' &&
    site.github === 'https://github.com/lla8ll' &&
    site.instagram === 'https://www.instagram.com/lla8ll' &&
    typeof site.email === 'string' && /^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(site.email), 'site');
  check(Array.isArray(apps) && apps.length === Object.keys(sites).length, 'apps');
  const seen = new Set();
  for (const app of apps) {
    check(Object.hasOwn(sites, app.slug) && !seen.has(app.slug), 'slug');
    seen.add(app.slug);
    const repo = 'https://github.com/lla8ll/' + repos[app.slug];
    check(app.siteUrl === sites[app.slug] && app.repoUrl === repo && app.releasesUrl === repo + '/releases', 'app links');
    check(app.icon === '/icons/' + app.slug + '.webp', 'icon');
    check(typeof app.accentColor === 'string' && /^#[\da-fA-F]{6}$/.test(app.accentColor), 'accentColor');
    check([app.nameAr, app.nameEn, app.description, app.tagline].every(text) && texts(app.features) && texts(app.tags), 'app text');
    check(app.version === null || version(app.version), 'web version');
    // android: null means a web-only PWA with no published Android release yet.
    check(app.android === null || version(app.android?.version), 'android version');
    if (app.privacyUrl) {
      const privacy = app.privacyUrl;
      check(privacy === (privacySites[app.slug] ?? sites[app.slug]) + '/privacy.html' ||
        privacy === repo + '/blob/main/README.md#الخصوصية-وحفظ-البيانات' ||
        privacy === repo + '/blob/main/README.md#الخصوصية-والبيانات-المحلية', 'privacyUrl');
    }
    for (const kind of app.android === null ? [] : ['apk','aab']) {
      const url = app.android[kind];
      if (url === null) continue;
      const prefixes = [app.android.version, app.android.version.slice(1)].map(tag => repo + '/releases/download/' + tag + '/');
      check(typeof url === 'string' && prefixes.some(prefix =>
        url.startsWith(prefix) && new RegExp('^[a-zA-Z0-9][a-zA-Z0-9._-]*\\.' + kind + '$').test(url.slice(prefix.length)) &&
        !/debug|unsigned/i.test(url.slice(prefix.length))), 'android asset');
    }
  }
}
