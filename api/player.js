const root = 'https://github.com/lla8ll/3bot-player/releases/';
const endpoint = 'https://api.github.com/repos/lla8ll/3bot-player/releases/latest';
const stable = /^v?\d+\.\d+\.\d+$/;

export function selectApk(release) {
  const tag = release?.tag_name;
  if (!stable.test(tag) || release.draft || release.prerelease) return null;
  const names = ['3bot-player-'+tag+'.apk', '3bot-player.apk'];
  for (const name of names) {
    const url = root+'download/'+tag+'/'+name;
    if (release.assets?.some(a => a.name === name && a.state === 'uploaded'
      && a.size > 0 && a.browser_download_url === url)) return url;
  }
  return null;
}

export async function resolvePlayer(request = fetch) {
  const options = {redirect:'manual', headers:{'User-Agent':'3bot-player-download'}};
  try {
    const r = await request(endpoint, {...options, signal:AbortSignal.timeout(4000)});
    if (r.ok) return selectApk(await r.json());
  } catch { /* Try the public latest redirect if the API is unavailable. */ }
  try {
    const head = url => request(url, {...options, method:'HEAD', signal:AbortSignal.timeout(2200)});
    const latest = await head(root+'latest');
    const link = latest.headers.get('location');
    if (!link?.startsWith(root+'tag/')) return null;
    const tag = link.slice((root+'tag/').length);
    if (!stable.test(tag)) return null;
    const url = root+'download/'+tag+'/3bot-player-'+tag+'.apk';
    const asset = await head(url);
    if (asset.ok || [302,307].includes(asset.status)) return url;
  } catch { /* Never redirect to an unverified file. */ }
  return null;
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (!['GET','HEAD'].includes(req.method)) return res.status(405).end();
  const target = await resolvePlayer();
  if (!target) {
    res.setHeader('Retry-After','60');
    return res.status(503).end();
  }
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=60');
  res.setHeader('Location',target);
  return res.status(307).end();
}
