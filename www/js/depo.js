/* Kayıtlar telefonda (IndexedDB) durur; ayarlar localStorage'da. */
(function (g) {
  'use strict';
  let db = null; const bellek = { eser: new Map(), ses: new Map() };
  const ac = () => db || (db = new Promise((ok, red) => { let r; try { r = indexedDB.open('rebabi', 1); } catch (e) { return red(e); } r.onupgradeneeded = () => { r.result.createObjectStore('eser', { keyPath: 'id' }); r.result.createObjectStore('ses'); }; r.onsuccess = () => ok(r.result); r.onerror = () => red(r.error); }));
  const is = async (k, tur, f) => { const d = await ac(); return new Promise((ok, red) => { const t = d.transaction(k, tur), r = f(t.objectStore(k)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => red(t.error); }); };
  const Depo = {
    kalici: true,
    async hepsi() { try { return await is('eser', 'readonly', s => s.getAll()); } catch (e) { Depo.kalici = false; return [...bellek.eser.values()]; } },
    async eser(id) { try { return await is('eser', 'readonly', s => s.get(id)); } catch (e) { return bellek.eser.get(id); } },
    async yaz(e) { try { await is('eser', 'readwrite', s => s.put(e)); } catch (h) { Depo.kalici = false; bellek.eser.set(e.id, e); } },
    async ses(id) { try { return await is('ses', 'readonly', s => s.get(id)); } catch (e) { return bellek.ses.get(id); } },
    async sesYaz(id, b) { try { await is('ses', 'readwrite', s => s.put(b, id)); } catch (h) { bellek.ses.set(id, b); throw h; } },
    async sil(id) { try { await is('eser', 'readwrite', s => s.delete(id)); await is('ses', 'readwrite', s => s.delete(id)); } catch (e) { bellek.eser.delete(id); bellek.ses.delete(id); } },
    ayar(v) { try { return Object.assign({}, v, JSON.parse(localStorage.getItem('rebabi-ayar') || '{}')); } catch (e) { return Object.assign({}, v); } },
    ayarYaz(a) { try { localStorage.setItem('rebabi-ayar', JSON.stringify(a)); } catch (e) { } }
  };
  g.Depo = Depo;
})(self);
