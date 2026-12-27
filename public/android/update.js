import { valid, compare } from './releases.js';

const cards = [...document.querySelectorAll('[data-app]')];
const key = '3bot.android.downloads.v1';
function apply(data) {
  for (const card of cards) {
    const slug = card.dataset.app;
    const file = data?.[slug];
    const version = card.querySelector('.data bdi, small');
    if (!valid(slug,file) || compare(file.tag,version.textContent) < 0) continue;
    version.textContent = 'v'+file.tag.replace(/^v/,'');
    card.querySelector('code').textContent = file.name;
    card.querySelector('.data span, .salary-file span').textContent = (file.bytes/1048576).toFixed(2)+' ميجابايت';
    card.querySelector('a').href = file.url;
    card.dataset.bytes = String(file.bytes);
    cache[slug] = file;
  }
  const total = cards.reduce((sum,c) => sum + Number(c.dataset.bytes),0);
  document.getElementById('total').textContent = (total/1048576).toLocaleString('ar-SA-u-nu-arab',
    {minimumFractionDigits:2,maximumFractionDigits:2});
}

const cache = {};
try { apply(JSON.parse(localStorage.getItem(key))); } catch { /* Storage may be blocked. */ }
let checking = false;
async function refresh() {
  if (checking || document.hidden) return;
  checking = true;
  try {
    const response = await fetch('/api/android',{signal:AbortSignal.timeout(10000)});
    if (!response.ok) return;
    apply(await response.json());
    localStorage.setItem(key, JSON.stringify(cache));
  } catch { /* Keep the last valid cards while offline. */ }
  finally { checking = false; }
}
refresh();
setInterval(refresh,600000);
document.addEventListener('visibilitychange',refresh);
window.addEventListener('online',refresh);
