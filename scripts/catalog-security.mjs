import { existsSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";
const fail = (app, field, reason) => {
  throw new Error(`Invalid catalog field: ${app}.${field}: ${reason}`);
};
const hasText = (x) => typeof x === "string" && x.trim().length > 0;
export const jsonLdText = (value) =>
  JSON.stringify(value).replaceAll("<", "\\u003c");
export const publishedApps = (data) =>
  data.apps
    .filter((a) => a.published)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
export function validateCatalog(data, { root } = {}) {
  const check = (ok, id, field, reason = "missing or invalid value") => {
    if (!ok) fail(id, field, reason);
  };
  const https = (s, kind) => {
    try {
      const u = new URL(s);
      return (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.port &&
        (kind === "repo"
          ? u.hostname === "github.com" &&
            /^\/lla8ll\/[\w.-]+(?:\/.*)?$/.test(u.pathname)
          : u.hostname === "3bot.dev" ||
            u.hostname.endsWith(".3bot.dev") ||
            (u.hostname === "github.com" && u.pathname.startsWith("/lla8ll/")))
      );
    } catch {
      return false;
    }
  };
  check(data?.site?.url === "https://3bot.dev", "site", "url");
  check(
    hasText(data.site.name) &&
      /^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(data.site.email),
    "site",
    "name/email",
  );
  check(
    data.site.github === "https://github.com/lla8ll" &&
      data.site.instagram === "https://www.instagram.com/lla8ll",
    "site",
    "social",
  );
  check(Array.isArray(data.apps), "catalog", "apps");
  const ids = new Set(),
    slugs = new Set(),
    orders = new Set();
  const asset = (path, id, field) => {
    check(
      typeof path === "string" &&
        /^\/(?:icons|screenshots)\/[a-zA-Z0-9_./-]+\.(?:svg|png|webp|jpg|avif)$/.test(
          path,
        ) &&
        !path.includes("..") &&
        !path.includes("//"),
      id,
      field,
      "unsafe asset path",
    );
    if (root) {
      const base = resolve(root, "public"),
        file = resolve(base, "." + path);
      check(existsSync(file), id, field, "file does not exist: " + path);
      check(
        realpathSync(file).startsWith(realpathSync(base) + sep),
        id,
        field,
        "asset escapes public",
      );
    }
  };
  for (const a of data.apps) {
    const id = a.id || "?";
    for (const [key, set] of [
      ["id", ids],
      ["slug", slugs],
    ]) {
      check(
        typeof a[key] === "string" &&
          /^[a-z][a-z0-9-]*$/.test(a[key]) &&
          !set.has(a[key]),
        id,
        key,
        "invalid or duplicate",
      );
      set.add(a[key]);
    }
    check(typeof a.published === "boolean", id, "published");
    check(
      Number.isSafeInteger(a.order) && a.order >= 0 && !orders.has(a.order),
      id,
      "order",
      "invalid or duplicate",
    );
    orders.add(a.order);
    for (const key of [
      "nameAr",
      "nameEn",
      "description",
      "tagline",
      "category",
    ])
      check(hasText(a[key]), id, key);
    for (const key of ["features", "keywords", "tags"])
      check(Array.isArray(a[key]) && a[key].every(hasText), id, key);
    check(/^#[\da-fA-F]{6}$/.test(a.accentColor), id, "accentColor");
    asset(a.icon, id, "icon");
    for (const key of ["siteUrl", "repoUrl", "releasesUrl", "privacyUrl"])
      if (a[key] != null)
        check(
          https(
            a[key],
            key === "repoUrl" || key === "releasesUrl" ? "repo" : "site",
          ),
          id,
          key,
          "expected approved HTTPS host",
        );
    if (a.previewUrl != null)
      check(
        ["/MyID/", "/markabati/", "/family/", "/objectives/"].includes(a.previewUrl) ||
          /^http:\/\/localhost:31\d\d\/[\w/-]*$/.test(a.previewUrl),
        id,
        "previewUrl",
      );
    check(
      a.version == null || /^v?\d+\.\d+\.\d+$/.test(a.version),
      id,
      "version",
    );
    check(
      a.updatedAt == null ||
        (/^\d{4}-\d{2}-\d{2}$/.test(a.updatedAt) &&
          !Number.isNaN(Date.parse(a.updatedAt))),
      id,
      "updatedAt",
    );
    check(
      a.web &&
        ["pwa", "offline"].every(
          (k) => a.web[k] === null || typeof a.web[k] === "boolean",
        ),
      id,
      "web",
    );
    check(
      a.privacy &&
        ["local", "server", "hybrid", "unknown"].includes(a.privacy.storage) &&
        [true, false, null].includes(a.privacy.accountRequired) &&
        hasText(a.privacy.description),
      id,
      "privacy",
    );
    check(
      a.platforms == null ||
        (Array.isArray(a.platforms) && a.platforms.every(hasText)),
      id,
      "platforms",
    );
    check(Array.isArray(a.screenshots), id, "screenshots");
    for (const [i, s] of a.screenshots.entries()) {
      asset(s.src, id, `screenshots[${i}].src`);
      check(
        hasText(s.alt) &&
          ["mobile", "desktop"].includes(s.kind) &&
          Number.isInteger(s.width) &&
          s.width > 0 &&
          Number.isInteger(s.height) &&
          s.height > 0,
        id,
        `screenshots[${i}]`,
      );
    }
    if (a.android != null) {
      const d = a.android;
      check(
        typeof d.available === "boolean" && /^v?\d+\.\d+\.\d+$/.test(d.version),
        id,
        "android",
      );
      for (const kind of ["apk", "aab"])
        if (d[kind] != null) {
          const prefixes = [d.version, d.version.replace(/^v/, "")].map(
            (v) => a.repoUrl + "/releases/download/" + v + "/",
          );
          check(
            typeof d[kind] === "string" &&
              prefixes.some(
                (p) =>
                  d[kind].startsWith(p) &&
                  new RegExp(
                    "^[a-zA-Z0-9][a-zA-Z0-9._-]*\\." + kind + "$",
                  ).test(d[kind].slice(p.length)),
              ) &&
              !/debug|unsigned/i.test(d[kind]),
            id,
            "android." + kind,
            "untrusted release asset",
          );
        }
      if (d.apk != null)
        check(
          Number.isSafeInteger(d.apkBytes) && d.apkBytes > 0,
          id,
          "android.apkBytes",
        );
      if (d.available)
        check(
          Boolean(d.apk) && a.releasesUrl === a.repoUrl + "/releases",
          id,
          "android.available",
          "requires official APK and release link",
        );
    }
  }
  return true;
}
