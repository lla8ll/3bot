import { apps, select, valid } from '../public/android/releases.js';

export async function latest(request = fetch) {
  const results = await Promise.allSettled(apps.map(async slug => {
    const response = await request('https://api.github.com/repos/lla8ll/'+slug+'/releases?per_page=15',{
      headers:{Accept:'application/vnd.github+json','User-Agent':'3bot-android-catalog'},
      redirect:'error', signal:AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('GitHub '+response.status);
    return select(slug,await response.json());
  }));
  return Object.fromEntries(results.flatMap((r,i) => r.value ? [[apps[i],r.value]] : []));
}


// A successful latest-list response is not proof that an older asset is gone.
// Confirm the exact tag and download URL; never treat transient errors as withdrawal.
const options = () => ({
  headers: {Accept: 'application/vnd.github+json', 'User-Agent': '3bot-android-catalog'},
  redirect: 'error', signal: AbortSignal.timeout(6000)
});
const headOptions = () => ({method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(6000)});
export async function verify(slug, tag, name, request = fetch) {
  const item = {tag, name, bytes: 1, url: 'https://github.com/lla8ll/'+slug+'/releases/download/'+tag+'/'+name};
  if (!valid(slug, item)) return null;
  const base = 'https://api.github.com/repos/lla8ll/'+slug+'/releases';
  try {
    const [list, exact, download] = await Promise.all([
      request(base+'?per_page=15', options()),
      request(base+'/tags/'+encodeURIComponent(tag), options()),
      request(item.url, headOptions())
    ]);
    if (!list.ok || download.status !== 404) return null;
    const releases = await list.json();
    if (!Array.isArray(releases) || !releases.every(r => typeof r?.tag_name==='string'
      && Array.isArray(r.assets) && typeof r.draft==='boolean' && typeof r.prerelease==='boolean')) return null;
    if (exact.status !== 404) {
      if (!exact.ok) return null;
      const release = await exact.json();
      if (release.tag_name!==tag || !Number.isSafeInteger(release.id) || release.id<=0
        || release.draft!==false || release.prerelease!==false) return null;
      const assets = await request(base+'/'+release.id+'/assets?per_page=100', options());
      if (!assets.ok || /rel="next"/.test(assets.headers?.get('link') || '')) return null;
      const files = await assets.json();
      // Full page is ambiguous even when an intermediary omits pagination headers.
      if (!Array.isArray(files) || files.length>=100
        || !files.every(a => typeof a?.name==='string' && typeof a.state==='string')
        || files.some(a => a.name===name)) return null;
    }
    let fallback = select(slug, releases);
    if (fallback?.url === item.url) return null;
    if (fallback) {
      try {
        const check = await request(fallback.url, headOptions());
        if (![200,302].includes(check.status)) fallback = null;
      } catch { fallback = null; }
    }
    return {withdrawn: {tag, name, url: item.url}, fallback};
  } catch { return null; }
}

export default async function handler(req,res) {
  if (req.query?.verify !== undefined) {
    const {verify: slug, tag, name} = req.query;
    const result = await verify(slug, tag, name);
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Vercel-CDN-Cache-Control','no-store');
    return res.status(200).json(result ?? {});
  }
  const data = await latest();
  const count = Object.keys(data).length;
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage='+(count === apps.length ? 540 : 120));
  res.status(count ? 200 : 503).json(data);
}
