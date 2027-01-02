import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { build } from "../scripts/build.mjs";
const read = (p) => readFileSync(p, "utf8");
const catalog = JSON.parse(read("src/data/apps.json"));
const apps = catalog.apps
  .filter((a) => a.published)
  .sort((a, b) => a.order - b.order);
test("static directory, navigation, gallery, metadata and Android match source", () => {
  const home = read("dist/index.html"),
    android = read("dist/android/index.html");
  assert.deepEqual(
    [...home.matchAll(/data-app="([^"]+)"/g)].map((m) => m[1]),
    apps.map((a) => a.id),
  );
  assert.deepEqual(
    [...android.matchAll(/href="([^"]+\.apk)"/g)].map((m) => m[1]),
    apps.filter((a) => a.android?.available).map((a) => a.android.apk),
  );
  for (const a of apps) {
    const path = "/apps/" + a.slug + "/",
      detail = read("dist" + path + "index.html");
    for (const page of [
      home,
      detail,
      read("dist/about/index.html"),
      read("dist/privacy/index.html"),
    ]) {
      assert(page.includes(a.nameAr));
      assert.match(page, /dir="rtl"/);
      assert.doesNotMatch(page, /localhost|3bot AI|غير معلن|api.github.com/);
      assert.equal(page.match(/<h1[ >]/g).length, 1);
    }
    assert(detail.includes("https://3bot.dev" + path));
    assert(read("dist/sitemap.xml").includes(path));
    assert.equal(detail.includes('.apk"'), !!a.android?.available);
    for (const feature of a.features) assert(detail.includes(feature));
    for (const s of a.screenshots) {
      assert(detail.includes(s.alt));
      assert(existsSync("dist" + s.src));
    }
  }
});
test("isolated add, edit, hide, restore and failed validation preserve previous output", (t) => {
  const output = ".catalog-test",
    data = structuredClone(catalog);
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const run = () => build({ catalog: data, output });
  const a = {
    ...data.apps.find((a) => a.android),
    slug: "trial",
    id: "trial",
    order: 0,
    nameAr: "تجربة",
    version: null,
    android: null,
  };
  data.apps.push(a);
  run();
  const page = () => read(output + "/apps/trial/index.html");
  assert(!page().includes('.apk"'));
  a.nameAr = "تجربة جديدة";
  a.version = "v3.1.2";
  a.order = 999;
  a.android = {
    version: "v3.1.2",
    available: true,
    apkBytes: 1000,
    apk: a.repoUrl + "/releases/download/v3.1.2/check.apk",
  };
  run();
  assert(page().includes(a.nameAr));
  assert(read(output + "/android/index.html").includes(a.android.apk));
  a.published = false;
  run();
  for (const f of [
    "index.html",
    "about/index.html",
    "privacy/index.html",
    "sw.js",
    "android/index.html",
    "sitemap.xml",
  ])
    assert.doesNotMatch(
      read(output + "/" + f),
      /تجربة جديدة|\/apps\/trial\/|check\.apk/,
    );
  assert(!existsSync(output + "/apps/trial"));
  a.published = true;
  run();
  const good = page();
  a.id = data.apps[0].id;
  assert.throws(run, /duplicate/);
  a.id = "trial";
  a.icon = "/icons/missing.webp";
  assert.throws(run, /does not exist/);
  assert.equal(page(), good);
});

for (const [id, route] of [['family','family'], ['goals','objectives']]) {
  test(id + ' runs locally with an independent installation and offline assets', () => {
    const base = '/' + route + '/'
    const app = apps.find(a=>a.id === id)
    assert.equal(app.siteUrl, 'https://' + route + '.3bot.dev')
    assert.equal(app.previewUrl, base)
    const manifest = JSON.parse(read('dist'+base+'manifest.webmanifest'))
    for (const field of ['id','scope','start_url']) assert.equal(manifest[field],base)
    const html = read('dist'+base+'index.html')
    const js = html.match(/<script defer src="([^"]+)"/)[1]
    assert.ok(js.startsWith(base))
    assert.doesNotMatch(html+read('dist'+js), /rafeqi|yawmi|رفيقي|supabase/i)
    for (const url of [base,js,...manifest.icons.map(i=>i.src)])
      assert.ok(read('dist/sw.js').includes(JSON.stringify(url)))
  })
}

test('four independent Android associations are published exactly and current download copy is accurate', () => {
  const expected = JSON.parse(read('public/.well-known/assetlinks.json'));
  assert.deepEqual(JSON.parse(read('dist/.well-known/assetlinks.json')), expected);
  assert.deepEqual(expected.map(a => a.target.package_name).sort(), ['dev.threebot.card','dev.threebot.family','dev.threebot.goals','dev.threebot.vehicles']);
  assert.equal(new Set(expected.flatMap(a => a.target.sha256_cert_fingerprints)).size, 4);
  assert.doesNotMatch(read('dist/android/index.html'), /حزم APK الرسمية السابقة لتجديد الهوية/);
  assert.doesNotMatch(read('dist/index.html'), /تنزيل APK السابق/);
});

test('generated Android catalog loads the safe release updater for all displayed APK cards', () => {
  const html = read('dist/android/index.html');
  assert.match(html, /<script type="module" src="\/android\/update.js"><\/script>/);
  assert.match(html, /id="total"/);
  assert.ok(existsSync('dist/android/update.js'));
  assert.ok(existsSync('dist/android/releases.js'));
  for (const a of apps.filter(a=>a.android?.available)) {
    const slug = a.repoUrl.split('/').pop();
    assert.ok(html.includes(`data-app="${slug}" data-bytes="${a.android.apkBytes}"`));
  }
});
