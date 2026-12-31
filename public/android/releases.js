export const apps = ['hafizati','3bot-notes','3bot-blog','3bot-salary','3bot-card','3bot-family','3bot-goals','3bot-vehicles'];

export function valid(slug, item) {
  return apps.includes(slug) && typeof item?.tag === 'string' && /^v?\d+\.\d+\.\d+$/.test(item.tag)
    && typeof item.name === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*\.apk$/i.test(item.name)
    && !/debug|unsigned/i.test(item.name) && Number.isSafeInteger(item.bytes) && item.bytes > 0
    && item.url === 'https://github.com/lla8ll/'+slug+'/releases/download/'+item.tag+'/'+item.name;
}

export function compare(a,b) {
  const parts = x => x.replace(/^v/,'').split('.').map(Number);
  const [x,y,z] = parts(a), [i,j,k] = parts(b);
  return x-i || y-j || z-k;
}

export function select(slug, releases) {
  const choices = [];
  for (const r of releases) {
    if (r.draft !== false || r.prerelease !== false || !Array.isArray(r.assets)) continue;
    const files = r.assets.filter(a => a.state === 'uploaded')
      .map(a => ({tag:r.tag_name,name:a.name,bytes:a.size,url:a.browser_download_url}))
      .filter(item => valid(slug,item));
    const candidates = files.length > 1 ? files.filter(f => /(?:^|[._-])universal[._-]/i.test(f.name)) : files;
    if (candidates.length === 1) choices.push(candidates[0]);
  }
  return choices.sort((a,b) => compare(b.tag,a.tag))[0] ?? null;
}
