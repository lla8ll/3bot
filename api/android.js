import { apps, select } from '../public/android/releases.js';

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

export default async function handler(req,res) {
  const data = await latest();
  const count = Object.keys(data).length;
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage='+(count === apps.length ? 540 : 120));
  res.status(count ? 200 : 503).json(data);
}
