/* Şifreli dosyaları, doğru şifre girildikten sonra bu cihazda açar */
const KOK = new URL('./', self.location).pathname;
let harita = null, hAnahtar = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'yenile') { harita = null; hAnahtar = null; } });
const db = (ad, depo) => new Promise((ok, no) => { const r = indexedDB.open(ad, 1); r.onupgradeneeded = () => depo.forEach(d => r.result.createObjectStore(d)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const al = (d, s, k) => new Promise((ok, no) => { const q = d.transaction(s).objectStore(s).get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function coz(ad, k) { const r = await fetch(KOK + 'v/' + ad + '.bin', { cache: 'no-cache' }); if (!r.ok) throw Error('yok'); const b = new Uint8Array(await r.arrayBuffer()); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); }
async function ver(yol) {
  try {
    if (!hAnahtar) { const d = await db('vefajet-anahtar', ['k']); hAnahtar = await al(d, 'k', 'a'); d.close(); }
    if (!hAnahtar) return Response.redirect(KOK, 302);
    harita ||= JSON.parse(new TextDecoder().decode(await coz('m', hAnahtar)));
    const f = harita[yol || 'index.html']; if (!f) return new Response('Bulunamadı', { status: 404 });
    return new Response(await coz(f[0], hAnahtar), { headers: { 'Content-Type': f[1], 'Cache-Control': 'no-store' } });
  } catch (e) { harita = null; hAnahtar = null; return yol ? new Response('Açılamadı', { status: 503 }) : Response.redirect(KOK + '?tekrar', 302); }
}
async function dosya(id) { const d = await db('vefajet-kayit', ['d', 'b']), b = await al(d, 'b', id); d.close(); return b ? new Response(b, { headers: { 'Content-Type': b.type || 'application/octet-stream', 'Content-Security-Policy': 'sandbox' } }) : new Response('', { status: 404 }); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (u.pathname.startsWith('/_blob/')) return e.respondWith(dosya(decodeURIComponent(u.pathname.slice(7))));
  if (u.pathname.startsWith(KOK + 'app/')) e.respondWith(ver(decodeURIComponent(u.pathname.slice(KOK.length + 4))));
});
