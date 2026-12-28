import { valid, compare } from './releases.js';

const cards = [...document.querySelectorAll('[data-app]')];
const key = '3bot.android.downloads.v1';
const withdrawnKey = '3bot.android.withdrawn.v1';
const current = {}, cache = {}, blocked = {};

// Persist only canonical public download URLs, not user data.
function identity(slug, url) {
  const prefix = 'https://github.com/lla8ll/'+slug+'/releases/download/';
  if (typeof url !== 'string' || !url.startsWith(prefix)) return null;
  const [tag, name, ...rest] = url.slice(prefix.length).split('/');
  if (rest.length) return null;
  const item = {tag, name, bytes: 1, url};
  return valid(slug, item) ? item : null;
}
function isBlocked(slug, file) {
  return blocked[slug]?.includes(file.url);
}
function render(card, file) {
  const slug = card.dataset.app;
  const version = card.querySelector('.data bdi, small');
  const size = card.querySelector('.data span, .salary-file span');
  const anchor = card.querySelector('a');
  if (file) {
    version.textContent = 'v'+file.tag.replace(/^v/,'');
    card.querySelector('code').textContent = file.name;
    size.textContent = (file.bytes/1048576).toFixed(2)+' ميجابايت';
    anchor.href = file.url;
    anchor.hidden = false;
    anchor.removeAttribute?.('aria-disabled');
    card.dataset.bytes = String(file.bytes);
  } else {
    version.textContent = '—';
    card.querySelector('code').textContent = 'لا يتوفر تنزيل';
    size.textContent = '—';
    anchor.removeAttribute?.('href');
    anchor.hidden = true;
    anchor.setAttribute?.('aria-disabled','true');
    card.dataset.bytes = '0';
  }
  current[slug] = file;
  cache[slug] = file;
}
function tally() {
  const total = cards.reduce((sum,c) => sum + Number(c.dataset.bytes),0);
  document.getElementById('total').textContent = (total/1048576).toLocaleString('ar-SA-u-nu-arab',
    {minimumFractionDigits:2,maximumFractionDigits:2});
}
function apply(data) {
  for (const card of cards) {
    const slug = card.dataset.app, file = data?.[slug], old = current[slug];
    const shown = card.querySelector('.data bdi, small').textContent;
    if (!valid(slug,file) || isBlocked(slug,file)) continue;
    if (old && (compare(file.tag,old.tag)<0 || (compare(file.tag,old.tag)===0 && file.url!==old.url))) continue;
    if (old===undefined && /^v?\d+\.\d+\.\d+$/.test(shown) && compare(file.tag,shown)<0) continue;
    render(card,file);
  }
  tally();
}

try {
  const prior = JSON.parse(localStorage.getItem(withdrawnKey));
  for (const card of cards) {
    const slug = card.dataset.app;
    if (Array.isArray(prior?.[slug])) blocked[slug] = prior[slug].filter(url => identity(slug,url));
  }
} catch {}
for (const card of cards) {
  const slug = card.dataset.app, item = identity(slug,card.querySelector('a').href);
  if (!item) continue;
  item.bytes = Number(card.dataset.bytes);
  if (!valid(slug,item)) continue;
  if (isBlocked(slug,item)) render(card,null);
  else current[slug] = item;
}
try {
  const prior = JSON.parse(localStorage.getItem(key));
  for (const card of cards) {
    const slug = card.dataset.app;
    if (blocked[slug]?.length && prior?.[slug]===null && current[slug]===null) render(card,null);
  }
  apply(prior);
} catch {}

async function confirm(card) {
  const slug = card.dataset.app, item = current[slug];
  if (!valid(slug,item)) return;
  try {
    const query = new URLSearchParams({verify:slug,tag:item.tag,name:item.name});
    const res = await fetch('/api/android?'+query,{signal:AbortSignal.timeout(25000),cache:'no-store'});
    if (!res.ok) return;
    const proof = await res.json(), w = proof?.withdrawn;
    if (w?.url!==item.url || w.tag!==item.tag || w.name!==item.name || current[slug]?.url!==item.url) return;
    blocked[slug] = [...new Set([...(blocked[slug]||[]),item.url])];
    const fallback = proof.fallback;
    render(card, valid(slug,fallback) && !isBlocked(slug,fallback) ? fallback : null);
  } catch {}
}

let checking = false;
async function refresh() {
  if (checking || document.hidden) return;
  checking = true;
  try {
    const response = await fetch('/api/android',{signal:AbortSignal.timeout(10000)});
    if (!response.ok) return;
    const data = await response.json();
    if (!data || typeof data!=='object' || Array.isArray(data)) return;
    apply(data);
    // A lower or missing list entry remains ambiguous until fresh exact proof.
    await Promise.all(cards.filter(card => {
      const slug = card.dataset.app, old = current[slug], next = data[slug];
      return valid(slug,old) && (!valid(slug,next) || next.url!==old.url);
    }).map(confirm));
    tally();
    localStorage.setItem(withdrawnKey,JSON.stringify(blocked));
    localStorage.setItem(key,JSON.stringify(cache));
  } catch { /* Keep the last valid cards while offline. */ }
  finally { checking = false; }
}
refresh();
setInterval(refresh,600000);
document.addEventListener('visibilitychange',refresh);
window.addEventListener('online',refresh);
