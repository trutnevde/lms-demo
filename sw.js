/*
 * Веб-приложение на телефоне (Денис 22.11): после первого захода открывается и без сети.
 * Страница — сначала из сети (новая версия сайта), без сети — сохранённая. Файлы сборки (в имени хеш) и значки —
 * из сохранённых, если есть, иначе из сети с сохранением. Чужие адреса (модель ИИ, Telegram) не трогаем.
 * Новая версия — новое имя кэша: старый удаляется при активации.
 */
const CACHE = 'lms-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

const save = (req, res) => {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => save(req, res))
        .catch(async () => (await caches.match(req)) || (await caches.match('./')) || Response.error()),
    );
    return;
  }

  event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => save(req, res))));
});
