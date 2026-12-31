import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const origin = 'https://3bot.dev';
const code = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function setup({network = async () => new Response('network'), put = async () => {}, names = ['3bot-v1', '3bot-v2', '3bot-v5', '3bot-v6', '3bot-v7', '3bot-v11', '3bot-v12', '3bot-v14', '3bot-v15', '3bot-v16', '3bot-v17', 'unrelated-cache']} = {}) {
  const handlers = {}, deleted = [], stored = new Map(), precache = [], writes = [], opened = [];
  const key = value => typeof value === 'string' ? new URL(value, origin).href : value.url;
  const cache = {
    async addAll(paths) { for (const path of paths) { precache.push(path); stored.set(key(path), new Response('cached ' + path)); } },
    async put(request, response) { await put(); writes.push([key(request), response.status]); stored.set(key(request), response); },
    async match(request) { return stored.get(key(request)); }
  };
  const caches = {
    async open(name) { opened.push(name); return cache; },
    async keys() { return names; },
    async delete(name) { deleted.push(name); },
    async match(request) { return cache.match(request); }
  };
  const self = {
    addEventListener(name, handler) { handlers[name] = handler; },
    skipWaiting: async () => {}, clients: {claim: async () => {}}
  };
  runInNewContext(code, {self, caches, fetch:network, URL, Response, location:new URL(origin)});
  const lifecycle = name => {
    let promise;
    handlers[name]({waitUntil(value) { promise=value; }});
    return promise;
  };
  const request = (path, {method='GET',mode='navigate'}={}) => {
    let promise;
    handlers.fetch({request:{url:key(path),method,mode},respondWith(value) { promise=value; }});
    return promise;
  };
  return {lifecycle, request, stored, precache, writes, deleted, opened};
}

test('install covers all linked app details and offline fallback; activation removes only old 3bot caches', async () => {
  const a=setup();
  await a.lifecycle('install');
  for (const path of ['/android/','/android/page.css','/apps/family/','/apps/goals/','/apps/markabati/','/apps/myid/','/apps/3bot-blog/','/apps/3bot-notes/','/apps/hafizati/','/apps/3bot-salary/','/offline.html','/3bot-ai-cover.jpg','/icons/family.webp','/icons/goals.webp','/icons/markabati.webp','/icons/myid.webp','/icons/brand-logo.webp','/icons/favicon-32.png','/screenshots/3bot-blog-desktop.webp','/screenshots/3bot-blog-mobile.webp','/screenshots/3bot-notes-desktop.webp','/screenshots/3bot-notes-mobile.webp','/screenshots/hafizati-desktop.webp','/screenshots/hafizati-mobile.webp','/icons/3bot-salary.webp','/screenshots/3bot-salary-desktop.webp','/screenshots/3bot-salary-mobile.webp']) assert.ok(a.precache.includes(path),path);
  await a.lifecycle('activate');
  assert.deepEqual(a.opened,['3bot-v18']);
  assert.deepEqual(a.deleted,['3bot-v1','3bot-v2','3bot-v5','3bot-v6','3bot-v7','3bot-v11','3bot-v12','3bot-v14','3bot-v15','3bot-v16','3bot-v17']);
});
test('network-first caches successful allowlisted resources only; 404 is not cached', async () => {
  const a=setup({network:async request=>new Response('network',{status:request.url.endsWith('/privacy/')?404:200})});
  assert.equal((await a.request('/about/')).status,200);
  assert.equal((await a.request('/privacy/')).status,404);
  assert.equal((await a.request('/not-a-route?unbounded=1')).status,200);
  assert.equal((await a.request('/about/?unbounded=1')).status,200);
  assert.deepEqual(a.writes,[[origin+'/about/',200]]);
});
test('network success survives a cache write failure', async () => {
  const a=setup({put:async()=>{throw Error('quota');}});
  assert.equal(await (await a.request('/about/')).text(),'network');
});
test('offline serves cached detail routes, explicit navigation fallback and explicit missing asset error', async () => {
  const a=setup({network:async()=>{throw Error('offline');}});
  await a.lifecycle('install');
  assert.equal(await (await a.request('/apps/family/')).text(),'cached /apps/family/');
  assert.equal(await (await a.request('/unvisited/')).text(),'cached /offline.html');
  assert.equal((await a.request('/missing.png',{mode:'no-cors'})).type,'error');
});
test('non-GET and foreign-origin requests are not intercepted', () => {
  const a=setup();
  assert.equal(a.request('/about/',{method:'POST'}),undefined);
  assert.equal(a.request('https://example.org/'),undefined);
});

test('approved cover is cached online and available offline without broadening the allowlist', async () => {
  const cover = readFileSync(new URL('../public/3bot-ai-cover.jpg', import.meta.url));
  let online = true;
  const a = setup({network: async request => {
    if (!online) throw Error('offline');
    return new Response(cover, {headers: {'Content-Type': 'image/jpeg'}});
  }});
  await a.lifecycle('install');
  assert.ok(a.precache.includes('/3bot-ai-cover.jpg'));
  const response = await a.request('/3bot-ai-cover.jpg', {mode:'no-cors'});
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), cover);
  await a.request('/3bot-ai-cover.jpg?unbounded=1', {mode:'no-cors'});
  assert.deepEqual(a.writes, [[origin+'/3bot-ai-cover.jpg',200]]);
  online = false;
  const cached = await a.request('/3bot-ai-cover.jpg', {mode:'no-cors'});
  assert.equal(cached.headers.get('Content-Type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await cached.arrayBuffer()), cover);
  assert.equal((await a.request('/3bot-ai-cover.jpg?unbounded=1',{mode:'no-cors'})).type, 'error');
});
