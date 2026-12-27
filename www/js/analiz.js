/* Çözümleme akışı: perde çizgisi → karar ve makam → notalar → vuruş → ölçü. */
(function (kok) {
  'use strict';
  const M = kok.Makam || require('./makam.js'), N = kok.Nota || require('./nota.js'), O = kok.Ogren || (typeof require !== 'undefined' ? require('./ogren.js') : null);

  /** ayar: { makam, kararHz, birim, ceyrek, usul, baslar, sade } — verilmeyenler tahmin edilir. */
  function coz(f0, guc, vurus, adim, ayar) {
    ayar = ayar || {}; const T = f0.length, kom = new Float32Array(T); for (let t = 0; t < T; t++) kom[t] = f0[t] > 0 ? 53 * Math.log2(f0[t] / 300) : NaN;
    const kayma = N.kaymaBul(kom, adim); let f = f0; if (kayma) { f = new Float32Array(T); for (let t = 0; t < T; t++) f[t] = f0[t] > 0 ? f0[t] * Math.pow(2, -kayma[t] / 53) : 0; }
    const th = M.tahmin(f, ayar.kararHz), ad = th.adaylar; if (!ad.length) return { bos: true };
    let sec = ad[0], mk = M.by[ayar.makam];
    if (mk) { const a = th.kararIcin(mk.id); sec = { id: mk.id, kararHz: ayar.kararHz ? sec.kararHz : a.kararHz, puan: a.puan }; } else mk = M.by[sec.id];
    // iki makamın dizisi aynıysa (uşşak–beyâtî gibi) ayırt eden seyirdir; güven düşük gösterilir
    const kararHz = sec.kararHz, r = N.bol(f0, guc, adim, kararHz, mk, { kayma, yuru: O && ((m, b) => O.yuru(m, b, 4)), sade: ayar.sade === undefined ? 1 : [1.35, 1, .7][ayar.sade] });
    if (!r.notalar.length) return { bos: true };
    const bb = N.birimBul(r.notalar, vurus, adim), birim = ayar.birim || bb.birim, iz = N.izgara(r.notalar, vurus, adim, birim, 60); const sade = ayar.sade === undefined ? 1 : ayar.sade, ceyrek = ayar.ceyrek || (birim < .3 ? 4 : 2); let no = N.oturt(r.notalar, iz, sade === 2 || (sade === 1 && birim >= .3));
    no = N.carpmalar(no, sade);
    const ot = N.olcuTahmin(no.filter(n => !n.carpma), vurus, iz, adim, ceyrek), son = r.notalar[r.notalar.length - 1];
    const seviye = bb.guven, serbest = seviye < .42;
    return {
      makam: mk.id, kararHz, rast: r.rast, adaylar: ad.slice(0, 6).map(a => ({ id: a.id, puan: +a.puan.toFixed(3), kararHz: a.kararHz })), kararlar: th.kararlar, merdiven: r.merdiven, notalar: no, birim: +(iz.length > 2 ? (iz[iz.length - 1] - iz[0]) / (iz.length - 1) : birim).toFixed(4), ceyrek,
      usul: ayar.usul || (serbest ? 'serbest' : ot.usul), baslar: ayar.baslar || [ot.bas], vurusGuven: +seviye.toFixed(2), izgara: iz.map(x => +x.toFixed(3)), kayma: kayma ? Array.from({ length: Math.ceil(T * adim) + 1 }, (_, s) => +kayma[Math.min(T - 1, Math.round(s / adim))].toFixed(2)) : null, sure: T * adim, sonNota: son.t + son.d
    };
  }
  const Analiz = { coz }; if (typeof module !== 'undefined' && module.exports) module.exports = Analiz; kok.Analiz = Analiz;
})(typeof globalThis !== 'undefined' ? globalThis : self);
