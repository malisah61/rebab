/* Kişisel kurulum: yanında gelen rebap seslerini bir kez "Benim rebabım" olarak kaydeder. */
(function (g) {
  'use strict';
  const U = g.Uyg, SURUM = 1; if (U.ayar.ozelSes === SURUM) return;
  U.ozelHazir = (async () => { try { const r = await fetch('ses/benim.bin'); if (!r.ok) return; const b = await r.arrayBuffer(), h = g.Ornek.oku(b); if (h.ses.length < 4) return; await g.Depo.sesYaz('rebabim', b); U.ayar.tini = { no: Date.now(), sesler: h.ses.length }; U.ayar.tiniSec = 'ben'; U.ayar.ozelSes = SURUM; U.ayarYaz(); U._bk = null; } catch (e) { } })();
})(self);
