/* Opens the planner offline. Your entries are not kept here: they live in local storage and Firestore.
   Planner files: newest from the network, saved copy when offline or slow.
   Fonts and the Firebase scripts: saved copy first. Everything else, Firebase API calls included, is left alone. */
const FILES = 'planner-files-v5', LIBS = 'planner-libs-v1';
const SHELL = ['./', 'index.html', 'style.css', 'scenes.js', 'app.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const shellUrls = new Set(SHELL.map(p => new URL(p, self.registration.scope).href));
const isLib = u => u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com' || (u.host === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(FILES).then(c => c.addAll([...shellUrls].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('planner-') && k !== FILES && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fresh(url) {
  const cache = await caches.open(FILES);
  const net = fetch(url, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(url, res.clone()); return res; });
  net.catch(() => {});
  const slow = new Promise(ok => setTimeout(ok, 4000));
  try { const res = await Promise.race([net, slow]); if (res?.ok) return res; } catch {}
  return await cache.match(url) || net;
}
async function lib(url) {
  const cache = await caches.open(LIBS), hit = await cache.match(url, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (res.ok) await cache.put(url, res.clone());
  return res;
}
/* A page can't see which font files Google's stylesheet loaded, so read the Latin ones from the stylesheet. */
async function keep(url) {
  const res = await lib(url);
  if (new URL(url).host !== 'fonts.googleapis.com') return;
  const files = [...(await res.clone().text()).matchAll(/\/\* latin \*\/[^}]*?url\(([^)]+)\)/g)].map(m => m[1]);
  await Promise.allSettled([...new Set(files)].map(lib));
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url); u.hash = '';
  if (isLib(u)) return e.respondWith(lib(u.href).catch(() => fetch(e.request)));
  u.search = '';
  if (shellUrls.has(u.href)) e.respondWith(fresh(u.href));
});
self.addEventListener('message', e => {
  const urls = (e.data?.keep || []).filter(s => { try { return isLib(new URL(s)); } catch { return false; } });
  e.waitUntil(Promise.allSettled(urls.map(keep)));
});
