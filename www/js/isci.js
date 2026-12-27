/* Arka plan işçisi: ağır hesaplar arayüzü dondurmasın diye burada yapılır. */
(function (g) {
  'use strict';
  if (g.MAKAM_MODEL) g.Makam.modelYukle(g.MAKAM_MODEL);
  const tekKanal = (L, R) => { if (!R) return null; let a = 0, b = 0; for (let i = 0; i < L.length; i += 7) { a += (L[i] - R[i]) ** 2; b += L[i] * L[i] + R[i] * R[i]; } return a < b * 2e-4 ? null : R; };
  const bankalar = {};
  const IS = {
    ezgi(v, ilerle) {
      let { L, R, sr } = v; R = tekKanal(L, R); if (sr !== 16000) { L = g.Ezgi.ornekle(L, sr, 16000); if (R) R = g.Ezgi.ornekle(R, sr, 16000); }
      const s = { oto: [82, 1000], erkek: [75, 480], kadin: [150, 950], tiz: [240, 1500] }[v.bolge || 'oto'], r = g.Ezgi.cikar(L, R, { alt: s[0], ust: s[1] }, ilerle); return [r, [r.f0.buffer, r.guc.buffer, r.vurus.buffer]];
    },
    analiz(v) { return [g.Analiz.coz(v.f0, v.guc, v.vurus, v.adim, v.ayar)]; },
    /** Rebabın gerçek sesleri: { no, b } saklanır, sentezde adıyla anılır. */
    banka(v) { for (const k in bankalar) delete bankalar[k]; if (v.b) bankalar[v.no] = v.b; return [true]; },
    /** Bir rebap kaydından ses bankası dosyası kurar. */
    bankaKur(v) { const b = g.Ornek.hazirla(v.L, v.sr, v.o); if (!b) return [null]; const hz = b.ses.map(s => s.hz), d = g.Ornek.yaz(b, 'Benim rebabım'); return [{ dosya: d, adet: hz.length, alt: Math.min(...hz), ust: Math.max(...hz), perde: new Set(hz.map(x => Math.round(Math.log2(x) * 12))).size }, [d]]; },
    sentez(v, ilerle) {
      const bk = bankalar[v.ses.banka] || null, d = v.nagme ? g.Rebap.nagme(v.nagme.f0, v.nagme.guc, v.nagme.adim, v.nagme.oran) : g.Rebap.denetim(v.notalar, v.sure, Object.assign({ titre: bk ? 0 : 1 }, v.ayar));
      const r = g.Rebap.cal(d, Object.assign({}, v.ses, { banka: bk }), ilerle), w = g.Rebap.wav(r.L, r.R, r.sr); return [w, [w]];
    },
    kaydir(v, ilerle) { const r = g.Kaydir.perde(v.L, v.R, v.sr, v.oran, ilerle), w = g.Rebap.wav(r.L, r.R, v.sr); return [w, [w]]; }
  };
  g.onmessage = e => {
    const { no, is, v } = e.data; let son = 0;
    try { const [s, t] = IS[is](v, p => { const z = Date.now(); if (z - son > 80) { son = z; g.postMessage({ no, ilerle: p }); } }); g.postMessage({ no, sonuc: s }, t || []); }
    catch (h) { g.postMessage({ no, hata: String(h && h.message || h) }); }
  };
})(self);
