// Routing middleware: serve the standalone apps from their own subdomains.
//
// The apps still live in this deployment under their canonical paths
// (/MyID, /family, /objectives, /markabati). On an app subdomain this
// middleware rewrites the public root-relative URL onto that path, so
// mycard.3bot.dev/ serves /MyID/ and markabati.3bot.dev/assets/* serves
// /markabati/assets/*. Requests that already carry the app path (the apps
// reference their assets that way) and shared mother-site assets pass
// through untouched. The main site redirects the old paths to the
// subdomains via vercel.json.

const APP_HOSTS = {
  "mycard.3bot.dev": "/MyID",
  "family.3bot.dev": "/family",
  "objectives.3bot.dev": "/objectives",
  "markabati.3bot.dev": "/markabati",
};

// Mother-site assets the apps reference at the root; never prefixed.
const SHARED_PREFIXES = ["/icons/", "/screenshots/", "/fonts/"];
const SHARED_EXACT = new Set(["/favicon.ico"]);

function next() {
  return new Response(null, { headers: { "x-middleware-next": "1" } });
}

export default function middleware(request) {
  const url = new URL(request.url);
  const base = APP_HOSTS[url.hostname];
  if (!base) return next();
  const path = url.pathname;
  if (path === "/api" || path.startsWith("/api/")) return next();
  if (path === base || path.startsWith(base + "/")) return next();
  if (SHARED_EXACT.has(path) || SHARED_PREFIXES.some((p) => path.startsWith(p))) return next();
  url.pathname = base + (path === "/" ? "/" : path);
  return new Response(null, {
    headers: { "x-middleware-rewrite": url.toString() },
  });
}
