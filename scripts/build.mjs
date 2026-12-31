import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  rmSync,
  renameSync,
  existsSync,
  readdirSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import {
  validateCatalog,
  publishedApps,
  jsonLdText,
} from "./catalog-security.mjs";
import { buildCenters } from "./centers.mjs";
export function build({
  root = join(dirname(fileURLToPath(import.meta.url)), ".."),
  catalog,
  output = "dist",
  preview = process.env.THREEBOT_PREVIEW === "1",
} = {}) {
  const data =
    catalog ??
    JSON.parse(readFileSync(join(root, "src/data/apps.json"), "utf8"));
  validateCatalog(data, { root });
  const { site } = data,
    apps = publishedApps(data),
    dist = join(root, output),
    stage = dist + ".next",
    previous = dist + ".previous";
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const write = (p, s) => {
    mkdirSync(dirname(join(stage, p)), { recursive: true });
    writeFileSync(join(stage, p), s);
  };
  // Explicit static inputs: neither draft data nor obsolete generated pages enter the output.
  for (const name of [
    "styles.css",
    "design.css",
    "app.js",
    "theme.js",
    "offline.html",
    "manifest.webmanifest",
    "favicon.ico",
  ])
    cpSync(join(root, "public", name), join(stage, name));
  for (const name of ["update.js", "releases.js"])
    write("android/" + name, readFileSync(join(root, "public/android", name), "utf8"));
  // Public Android Digital Asset Links; use the reviewed explicit file only.
  write(".well-known/assetlinks.json", readFileSync(join(root, "public/.well-known/assetlinks.json"), "utf8"));
  for (const dir of [
    "fonts",
    ...apps
      .map((a) => a.previewUrl)
      .filter((x) => /^\/[a-zA-Z0-9-]+\/$/.test(x))
      .map((x) => x.slice(1, -1)),
  ])
    if (!["family", "objectives"].includes(dir) && existsSync(join(root, "public", dir)))
      cpSync(join(root, "public", dir), join(stage, dir), { recursive: true });
  const assets = new Set([
    
    "/icons/brand-logo.webp",
    "/icons/favicon-16.png",
    "/icons/favicon-32.png",
    "/icons/icon-180.png",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-maskable-512.png",
    "/icons/banner.webp",
    "/icons/orbits.svg",
    "/icons/player-banner.webp",
  ]);
  for (const a of apps) {
    assets.add(a.icon);
    for (const s of a.screenshots) assets.add(s.src);
  }
  for (const path of assets) {
    mkdirSync(dirname(join(stage, path)), { recursive: true });
    cpSync(join(root, "public", path), join(stage, path));
  }
  const ext = 'target="_blank" rel="noopener noreferrer"';
  const link = (href, label, cl = "", external = false) =>
    href
      ? `<a class="${cl}" href="${esc(href)}" ${external ? ext : ""}>${label}</a>`
      : "";
  const icon = (a, size = 84) =>
    `<img src="${esc(a.icon)}" alt="" width="${size}" height="${size}" decoding="async">`;
  const open = (a) =>
    preview
      ? a.previewUrl?.replace("http://localhost:", "http://127.0.0.1:")
      : a.previewUrl?.startsWith("/")
        ? a.previewUrl
        : a.siteUrl;
  const apk = (a) => a.android?.available && a.android.apk;
  const badges = (a) =>
    `<div class="badges">${a.version ? `<span>الويب <bdi>${esc(a.version)}</bdi></span>` : ""}${a.web.pwa === true ? "<span>قابل للتثبيت</span>" : ""}${a.web.offline === true ? "<span>دون اتصال</span>" : ""}${a.privacy.storage === "local" ? "<span>بيانات محلية</span>" : ""}${a.privacy.accountRequired === false ? "<span>دون حساب إلزامي</span>" : ""}${apk(a) ? `<span>أندرويد</span>` : ""}</div>`;
  const githubIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.88c-2.78.6-3.37-1.18-3.37-1.18-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.58 9.58 0 0 1 12 6.8c.85 0 1.7.11 2.5.34 1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.77c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>';
  const repoSlug = a => a.repoUrl?.split('/').pop();
  const releaseAttrs = a => apk(a) ? ` data-release-app="${esc(repoSlug(a))}" data-bytes="${a.android.apkBytes}"` : '';
  const releaseMeta = a => apk(a) ? `<div class="data apk-metadata"><bdi>${esc(a.android.version)}</bdi><span class="apk-bytes">${(a.android.apkBytes / 1048576).toFixed(2)} ميجابايت</span><code class="sr-only">${esc(a.android.apk.split('/').pop())}</code></div>` : '';
  const apkLink = a => apk(a) ? `<a data-apk class="btn apk-download" href="${esc(apk(a))}" ${ext}>تنزيل APK <span aria-hidden="true">↓</span></a>` : '';
  const actions = (a, detail = false) =>
    `<div class="actions">${link(open(a), 'افتح التطبيق <span aria-hidden="true">↖</span>', "btn primary", !preview)}${!detail ? link("/apps/" + a.slug + "/", "التفاصيل", "btn") : link(a.repoUrl,"GitHub","btn",true)}${apkLink(a)}</div>`;
  const card = (a) =>
    `<article class="app-card accent-${a.slug}" data-app="${a.id}" data-category="${esc(a.category)}" data-search="${esc([a.nameAr, a.nameEn, a.tagline, a.description, ...a.keywords].join(" "))}" data-offline="${a.web.offline === true}" data-pwa="${a.web.pwa === true}" data-local="${a.privacy.storage === "local"}" data-account="${a.privacy.accountRequired === false}" data-android="${Boolean(apk(a))}"${releaseAttrs(a)}>${a.repoUrl ? `<a class="repo-icon" href="${esc(a.repoUrl)}" ${ext} aria-label="GitHub — ${esc(a.nameAr)}">${githubIcon}</a>` : ''}<div class="card-heading">${icon(a,64)}<div><h3><a href="/apps/${a.slug}/"><bdi>${esc(a.nameAr)}</bdi> <bdi class="brand-suffix">3bot</bdi></a></h3><span class="eyebrow">${esc(a.category)}</span></div></div><p class="card-description">${esc(a.tagline)}</p>${badges(a)}${releaseMeta(a)}${actions(a)}</article>`;
  const playerCard = `<section class="player-card" aria-label="3BOT Player للتلفزيون"><div><span class="eyebrow">متوفر للتلفزيون الذكي</span><h2><bdi>3BOT Player</bdi></h2><p>مشغّل <bdi>Android TV</bdi> لاشتراكات المستخدم بصيغة Xtream Codes. لا يوفّر التطبيق قنوات أو محتوى؛ شغّل اشتراكك على جهازك.</p><div class="player-code"><span>كود <bdi>Downloader</bdi> الثابت</span><code>7931597</code></div><div class="actions">${link('/player','تنزيل APK للتلفزيون ↓','btn primary')}${link('https://github.com/lla8ll/3bot-player/releases','الإصدارات','btn',true)}${link('https://aftv.news/7931597','Downloader','text-link',true)}</div></div><img src="/icons/player-banner.webp" width="960" height="540" loading="lazy" alt="بانر 3BOT Player الجديد"></section>`;
  const nav = (path) =>
    [
      ["/", "الرئيسية"],
      ["/#apps", "التطبيقات"],
      ["/android/", "تحميل أندرويد"],
      ["/about/", "عن 3bot"],
    ]
      .map(
        ([url, label]) =>
          `<a href="${url}"${url === path ? ' aria-current="page"' : ""}>${label}</a>`,
      )
      .join("");
  const layout = ({
    title,
    description,
    path,
    body,
    og = "/icons/banner.webp",
    schema,
  }) =>
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${preview ? '<meta name="robots" content="noindex,nofollow">' : ""}<link rel="canonical" href="${site.url}${path}"><meta property="og:type" content="website"><meta property="og:site_name" content="3bot"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${site.url}${path}"><meta property="og:image" content="${site.url}${og}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${site.url}${og}"><meta name="theme-color" content="#07112E"><link rel="icon" href="/icons/favicon-32.png"><link rel="apple-touch-icon" href="/icons/icon-180.png"><link rel="manifest" href="/manifest.webmanifest"><script src="/theme.js"></script><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/design.css">${schema ? `<script type="application/ld+json">${jsonLdText(schema)}</script>` : ""}</head><body><a class="skip-link" href="#main">تخطَّ إلى المحتوى</a><header class="topbar"><div class="header-inner"><a class="brand" href="/" aria-label="3bot — الرئيسية"><img src="/icons/brand-logo.webp" width="48" height="48" alt=""><bdi>3bot</bdi></a><nav id="mainNav" aria-label="التنقل الرئيسي">${nav(path)}${link("mailto:" + site.email, "تواصل")}</nav><div class="header-controls"><a class="nav-github" href="${esc(site.github)}" ${ext}>${githubIcon} GitHub</a><div class="theme-switch"><svg class="theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/></svg><svg class="theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/></svg><label class="sr-only" for="themeSelect">المظهر</label><select id="themeSelect" title="المظهر"><option value="auto">تلقائي</option><option value="light">فاتح</option><option value="dark">داكن</option></select></div><button class="menu-toggle" id="menuToggle" type="button" aria-controls="mainNav" aria-expanded="false" aria-label="فتح القائمة">☰</button></div></div></header><main id="main" tabindex="-1">${body}</main><footer><div class="footer-inner"><div><a class="brand" href="/" aria-label="3bot — الرئيسية"><img src="/icons/brand-logo.webp" alt="" width="48" height="48"><bdi>3bot</bdi></a><p>أدوات صغيرة. مساحة أكبر ليومك.</p></div><nav aria-label="روابط التطبيقات">${apps.map((a) => link("/apps/" + a.slug + "/", esc(a.nameAr))).join("")}</nav><nav aria-label="روابط الموقع">${nav(path)}${link("/privacy/", "الخصوصية")}${link(site.github, "GitHub", "", true)}${link("mailto:" + site.email, "تواصل بالبريد")}</nav></div><p class="copyright">© <span data-year>${new Date().getFullYear()}</span> عبدالله عياش – <bdi>3bot</bdi> · جميع الحقوق محفوظة</p></footer><button type="button" id="backTop" class="back-top" hidden aria-label="العودة إلى الأعلى">↑</button><dialog id="galleryDialog" aria-label="معرض صور التطبيق"><div class="gallery-controls"><button id="galleryClose" type="button">إغلاق ×</button><button id="galleryPrev" type="button" aria-label="الصورة السابقة">→</button><button id="galleryNext" type="button" aria-label="الصورة التالية">←</button></div><img id="galleryImage" alt=""><p id="galleryCaption" aria-live="polite"></p></dialog><script src="/app.js" defer></script>${body.includes('data-release-app="') ? '<script type="module" src="/android/update.js"></script>' : ""}</body></html>`;
  const categories = [...new Set(apps.map((a) => a.category))];
  const filters = `<form class="filters" id="filters" role="search"><div class="search-field"><label for="search">ابحث عن تطبيق</label><input id="search" name="search" type="search" placeholder="ابحث عن تطبيق…" autocomplete="off"></div><details class="feature-pop"><summary>☷ <span>الخصائص</span></summary><div class="feature-panel"><fieldset><legend>خصائص التطبيق</legend>${[
    ["offline", "دون اتصال"], ["pwa", "PWA"], ["local", "بيانات محلية"], ["account", "دون حساب إلزامي"], ["android", "أندرويد"],
  ].map(([v,l]) => `<label class="filter-chip"><input type="checkbox" name="feature" value="${v}">${l}</label>`).join("")}</fieldset><button type="reset" class="text-link">مسح المرشحات</button></div></details><div class="category-field"><label for="category">التصنيف</label><select id="category" tabindex="-1"><option value="">الكل</option>${categories.map(c=>`<option>${esc(c)}</option>`).join("")}</select><div class="category-pills" role="group" aria-label="التصنيفات"><button type="button" data-category-value="" aria-pressed="true">الكل</button>${categories.map(c=>`<button type="button" data-category-value="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join("")}</div></div></form>`;
  const why = `<section class="section"><div class="section-heading"><span class="eyebrow">فكرة بسيطة، تفاصيل مدروسة</span><h2>لماذا 3bot؟</h2></div><div class="value-grid">${[
    ["عربي أولًا", "واجهات تراعي اتجاه العربية واحتياجاتك اليومية."],
    [
      "خصوصية واضحة",
      "اعرف أين تُحفظ بياناتك؛ المزامنة اختيارية في التطبيقات التي تدعمها.",
    ],
    ["مفتوح المصدر", "المشاريع ذات الترخيص الموثق مرتبطة بمستودعاتها."],
    ["خفيف وسريع", "أدوات محددة الوظيفة، سهلة الوصول والاستخدام."],
    ["دون اتصال", "ميزة تدعمها بعض التطبيقات؛ راجع شارة التطبيق."],
    ["متعدد الأجهزة", "افتح أدوات الويب من جهازك، وثبّت التطبيقات الداعمة."],
  ]
    .map(
      ([h, p]) =>
        `<article><span class="value-mark" aria-hidden="true">✦</span><h3>${h}</h3><p>${p}</p></article>`,
    )
    .join("")}</div></section>`;
  const author = `<section class="section author"><div><span class="eyebrow">وراء الأدوات</span><h2>مرحبًا، أنا عبدالله عياش</h2><p>مطور تطبيقات ومواقع عربية. أسعى من خلال 3bot إلى بناء أدوات رقمية بسيطة وعملية تساعدك في حياتك اليومية، مع الاهتمام بالسرعة وسهولة الاستخدام والخصوصية.</p><div class="actions">${link(site.github, "GitHub", "btn", true)}${link(site.instagram, "إنستغرام", "btn", true)}${link("mailto:" + site.email, "البريد الإلكتروني", "text-link")}</div></div><img class="suite-banner" src="/icons/banner.webp" alt="منظومة 3bot وتطبيقاتها الثمانية" width="1344" height="756" loading="lazy"></section>`;
  const home = `<section class="hero"><div class="hero-grid"><div class="hero-copy"><span class="eyebrow">منظومة <bdi>3bot</bdi></span><h1>تطبيقات عربية<br><span class="gradient">تحترم خصوصيتك</span></h1><p>أدوات صغيرة وسريعة لتدوين أفكارك، وتنظيم ميزانيتك، ومتابعة أهدافك. مفتوحة المصدر وتعمل على الويب وأندرويد.</p><div class="actions">${link("#apps", 'استكشف التطبيقات <span aria-hidden="true">↓</span>', "btn primary big")}${link("/android/", "تحميل أندرويد", "btn big")}</div></div><div class="hero-orbit" aria-label="منظومة 3bot"><div class="orbit-haze" aria-hidden="true"></div><img class="orbit-lines" src="/icons/orbits.svg" alt="" width="640" height="460">${apps.map((a,i) => `<a href="/apps/${a.slug}/" class="orbit-item orbit-item-${i} accent-${a.slug}" aria-label="${esc(a.nameAr)}">${icon(a,112)}</a>`).join("")}<span class="orbit-center"><img src="/icons/brand-logo.webp" width="160" height="160" alt="3bot"></span></div></div></section><section id="apps" class="section catalog"><div class="section-heading"><h2>تطبيقات <bdi>3bot</bdi> <span id="resultCount" class="result-count" role="status" aria-live="polite" aria-label="عدد التطبيقات">${apps.length}</span></h2></div>${filters}<div class="app-grid" id="appGrid">${apps.map(card).join("")}</div><div id="emptyResults" class="empty-state" hidden><h3>لم نعثر على تطبيق يطابق بحثك</h3><p>جرّب كلمة أخرى أو امسح المرشحات.</p><button id="resetFilters" class="btn primary" type="button">عرض جميع التطبيقات</button></div></section>${why}${author}${playerCard}`;
  write(
    "index.html",
    layout({
      title: "3bot | تطبيقات عربية صغيرة وسريعة تحترم خصوصيتك",
      description:
        "اكتشف تطبيقات 3bot للملاحظات وحفظ النصوص وإدارة الميزانية والأهداف والعائلة والمركبات، بتجربة سهلة وسريعة وخصوصية واضحة.",
      path: "/",
      body: home,
      schema: {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "3bot",
        url: site.url,
        logo: site.url + "/icons/icon-512.png",
      },
    }),
  );
  for (const a of apps) {
    const shots = a.screenshots.length
      ? `<section class="detail-section"><h2>لقطات من التطبيق</h2><div class="screenshots">${a.screenshots.map((s) => `<figure><button class="shot-button" type="button" data-gallery="${esc(s.src)}" data-alt="${esc(s.alt)}" aria-label="تكبير: ${esc(s.alt)}"><img src="${esc(s.src)}" alt="${esc(s.alt)}" width="${s.width}" height="${s.height}" loading="lazy"></button><figcaption>${s.kind === "mobile" ? "على الجوال" : "على الكمبيوتر"}</figcaption></figure>`).join("")}</div></section>`
      : "";
    const body = `<section class="section detail accent-${a.slug}"${releaseAttrs(a)}>${link("/#apps", "← جميع التطبيقات", "back-link")}<div class="detail-heading">${icon(a, 136)}<div><span class="eyebrow">${esc(a.category)}</span><h1><bdi>${esc(a.nameAr)}</bdi></h1><span lang="en" dir="ltr" class="english">${esc(a.nameEn)}</span></div></div><p class="lead">${esc(a.tagline)}</p>${badges(a)}${releaseMeta(a)}${actions(a, true)}<p class="description">${esc(a.description)}</p>${a.updatedAt ? `<p class="muted">آخر تحديث موثق للشفرة: <time>${esc(a.updatedAt)}</time></p>` : ""}<div class="detail-columns"><section><h2>ماذا يمكنك أن تفعل؟</h2><ul class="feature-list">${a.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section><section class="privacy-box"><span class="eyebrow">بياناتك، بوضوح</span><h2>الخصوصية والمتطلبات</h2><p>${esc(a.privacy.description)}</p>${a.requirements ? `<p>${esc(a.requirements)}</p>` : ""}<p>${(a.platforms ?? []).map(esc).join(" · ")}${a.license ? " · " + esc(a.license) : ""}</p>${link(a.privacyUrl, "قراءة سياسة الخصوصية", "text-link", true)}${link(a.releasesUrl, "الإصدارات على GitHub", "text-link", true)}${a.android && !apk(a) ? `<p class="muted">${esc(a.android.status ?? "إصدار أندرويد غير متاح للتنزيل حاليًا")}</p>` : ""}</section></div>${shots}<section class="detail-section"><h2>اكتشف أيضًا</h2><div class="related">${apps
      .filter((b) => b.id !== a.id)
      .slice(0, 3)
      .map(
        (b) =>
          `<a href="/apps/${b.slug}/">${icon(b, 40)}<bdi>${esc(b.nameAr)}</bdi></a>`,
      )
      .join("")}</div></section></section>`;
    write(
      `apps/${a.slug}/index.html`,
      layout({
        title: `${a.nameAr} | ${a.nameEn}`,
        description: a.tagline,
        path: `/apps/${a.slug}/`,
        body,
        og: a.icon,
        schema: {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: a.nameEn,
          alternateName: a.nameAr,
          description: a.description,
          applicationCategory: a.category,
          operatingSystem: (a.platforms ?? []).join(", "),
          url: site.url + `/apps/${a.slug}/`,
        },
      }),
    );
  }
  const downloads = apps.filter(apk),
    total = downloads.reduce((n, a) => n + a.android.apkBytes, 0);
  const android = `<section class="section prose android-page">${link('/', '← الرئيسية', 'back-link')}<div class="droidhead"><span class="eyebrow">إصدارات <bdi>GitHub</bdi></span><h1>تحميل <span class="gradient">أندرويد</span></h1><p class="lead">حزم APK الرسمية الموقّعة لتطبيقات 3bot. اختر تطبيقك ونزّل ملف APK مباشرة من مستودعه.</p>${link('#install','كيفية تثبيت التطبيق ←','text-link')}</div>${downloads.length ? `<div class="download-heading"><h2>التطبيقات المتاحة <span class="result-count">${downloads.length}</span></h2><p>الحجم الإجمالي <bdi id="total">${(total / 1048576).toFixed(2)}</bdi> ميجابايت</p></div><div class="download-list">${downloads.map((a) => `<article class="download-row" data-app="${esc(repoSlug(a))}" data-bytes="${a.android.apkBytes}" data-release-app="${esc(repoSlug(a))}"><div class="download-main">${icon(a,54)}<div><h3>${link('/apps/'+a.slug+'/',esc(a.nameAr)+' <bdi class="brand-suffix">3bot</bdi>')}</h3><div class="data"><bdi>${esc(a.android.version)}</bdi> · <span>${(a.android.apkBytes / 1048576).toFixed(2)} ميجابايت</span></div><code class="apk-file">${esc(a.android.apk.split("/").pop())}</code></div></div><div class="download-actions">${apkLink(a)}<a href="${esc(a.releasesUrl)}" class="text-link" ${ext} aria-label="الإصدارات الرسمية لـ ${esc(a.nameAr)}">${githubIcon}</a></div></article>`).join("")}</div>` : '<div class="empty-state"><h2>حزم الهوية الجديدة قيد التجهيز</h2><p>لا توجد حزم APK رسمية متاحة هنا حاليًا. يمكنك استخدام تطبيقات الويب إلى حين اكتمال البناء والتوقيع.</p><a class="btn primary" href="/#apps">استكشف تطبيقات الويب</a></div>'}<details id="install"><summary>كيفية تثبيت التطبيق على أندرويد</summary><ol><li>تحقّق من المستودع الرسمي واسم الملف وإصداره قبل التنزيل.</li><li>نزّل ملف APK على جهازك، ثم افتحه.</li><li>اسمح بالتثبيت من هذا المصدر عند الحاجة، وألغِ الإذن بعد التثبيت.</li><li>اقرأ الأذونات المطلوبة. تغيير معرّف التطبيق يعني تثبيتًا جديدًا؛ احتفظ بنسخة احتياطية من بياناتك.</li></ol></details>${playerCard}</section>`;
  write(
    "android/index.html",
    layout({
      title: "تحميل أندرويد | 3bot",
      description: "حزم تطبيقات 3bot الرسمية لأندرويد وخطوات تثبيتها.",
      path: "/android/",
      body: android,
    }),
  );
  write(
    "about/index.html",
    layout({
      title: "عن 3bot",
      description: "أدوات عربية يومية يصنعها عبدالله عياش.",
      path: "/about/",
      body: `<section class="section prose"><h1>عن 3bot</h1><p class="lead">تطبيقات صغيرة تمنحك مساحة أكبر لما يهمك.</p><p>تختلف خصائص كل أداة بحسب وظيفتها. المدونة تعتمد على خادم للحسابات والمحتوى، بينما تبدأ أدوات أخرى بحفظ محلي مع مزامنة اختيارية حيث تتوفر.</p><div class="app-grid">${apps.map(card).join("")}</div></section>${author}`,
    }),
  );
  write(
    "privacy/index.html",
    layout({
      title: "الخصوصية | 3bot",
      description: "أين تُحفظ البيانات في منصة 3bot وتطبيقاتها.",
      path: "/privacy/",
      body: `<section class="section prose"><h1>خصوصية واضحة</h1><p>دليل 3bot موقع ثابت بلا إعلانات أو أدوات تتبع في شفرته. يحفظ المتصفح تفضيل المظهر وملفات لازمة للعمل دون اتصال. قد تعالج الاستضافة بيانات الطلب التقنية.</p>${apps.map((a) => `<section><h2>${esc(a.nameAr)}</h2><p>${esc(a.privacy.description)}</p>${link(a.privacyUrl, "سياسة التطبيق", "text-link", true)}</section>`).join("")}</section>`,
    }),
  );
  write(
    "404.html",
    layout({
      title: "الصفحة غير موجودة | 3bot",
      description: "العودة إلى تطبيقات 3bot.",
      path: "/404",
      body: '<section class="section empty-state"><h1>الصفحة غير موجودة</h1><a class="btn primary" href="/">العودة للرئيسية</a></section>',
    }),
  );
  const centers = buildCenters({root, stage, apps, write, esc, preview});
  const paths = [
    ...centers.pages,
    "/",
    "/about/",
    "/privacy/",
    "/android/",
    ...apps.map((a) => `/apps/${a.slug}/`),
  ];
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${site.url}${p}</loc></url>`).join("")}</urlset>`,
  );
  write(
    "robots.txt",
    preview
      ? "User-agent: *\nDisallow: /\n"
      : `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`,
  );
  write(
    "styles.css",
    readFileSync(join(stage, "styles.css"), "utf8") +
      "\n" +
      apps
        .map((a) => `.accent-${a.slug}{--accent:${a.accentColor}}`)
        .join("\n") + "\n" + apps.map((a,i)=>{const theta=-Math.PI/2+Math.PI/apps.length+2*Math.PI*i/apps.length; const x=(50+34.69*Math.cos(theta)).toFixed(3),y=(50+33.913*Math.sin(theta)).toFixed(3);return `.orbit-item-${i}{--x:${x}%;--y:${y}%;--sz:${Math.min(12.5,100/apps.length)}%;--lamp:${a.accentColor}}`;}).join("\n"),
  );
  const designFonts = ["alexandria-500","alexandria-600","alexandria-700","ibm-400","ibm-500","ibm-600","manrope-800"].map(n=>`/fonts/${n}.woff2`);
  const core = [
    ...paths,
    ...centers.assets,
    "/fonts/regular.woff2",
    "/fonts/bold.woff2",
    ...designFonts,
    "/design.css",
    "/offline.html",
    "/styles.css",
    "/app.js",
    "/theme.js",
    "/android/update.js",
    "/android/releases.js",
    "/manifest.webmanifest",
    ...assets,
  ];
  const digest = createHash("sha256")
    .update(JSON.stringify(apps))
    .update(Buffer.concat([...centers.pages.map(p => p+"index.html"), ...centers.assets].map(p => readFileSync(join(stage,p)))))
    .update(readFileSync(join(stage, "theme.js")))
    .update(
      Buffer.concat([...assets].map((path) => readFileSync(join(stage, path)))),
    )
    .update(readFileSync(join(stage, "styles.css")))
    .update(readFileSync(join(stage, "design.css")))
    .update(Buffer.concat(designFonts.map(path=>readFileSync(join(stage,path)))))
    .update(readFileSync(join(stage, "app.js")))
    .update(readFileSync(join(stage, "index.html")))
    .update(readFileSync(join(stage, "android/index.html")))
    .update(readFileSync(join(stage, "android/update.js")))
    .update(readFileSync(join(stage, "android/releases.js")))
    .digest("hex")
    .slice(0, 12);
  write(
    "sw.js",
    readFileSync(join(root, "public/sw.js"), "utf8").replace(
      "/* GENERATED_CONFIG */",
      `const CACHE='3bot-catalog-${digest}';\nconst CORE=${JSON.stringify(core)};`,
    ),
  );
  // Swap only after every page and resource is generated successfully.
  rmSync(previous, { recursive: true, force: true });
  if (existsSync(dist)) renameSync(dist, previous);
  try {
    renameSync(stage, dist);
  } catch (e) {
    if (existsSync(previous)) renameSync(previous, dist);
    throw e;
  }
  rmSync(previous, { recursive: true, force: true });
  return { apps: apps.length, pages: paths.length, output: dist };
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(build()));
