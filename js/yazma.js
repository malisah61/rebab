/* Yazarak ekle: nota adlarını yazma ya da güfteye ezgi kurma ekranı. */
(function (g) {
  'use strict';
  const U = g.Uyg, { $, app, ik, k, IS } = U, M = g.Makam, HIZ = [44, 50, 56, 63, 72, 80, 88, 96, 108, 120];
  const bos = tur => ({ tur, metin: '', makam: 'ussak', usul: tur === 'gufte' ? 'duyek' : 'sofyan', tempo: 72, tohum: 1 });
  IS.yazAc = () => { U.yazi = U.yazi && !U.yazi.id ? U.yazi : bos('nota'); U.git('yaz'); };
  IS.yazDuzenle = () => { U.yazi = Object.assign({}, U.eser.yazi, { id: U.eser.id, ad: U.eser.ad }); U.git('yaz'); };
  U.EKRAN.yaz = () => {
    const y = U.yazi, nota = y.tur === 'nota'; app.innerHTML = `<header class="bas"><button class="ik" data-is="git" data-e="eserler" aria-label="Geri">${ik('geri')}</button><h1>Yazarak ekle</h1></header>
      <div class="ad2" style="margin:8px 0 14px"><button data-is="yazTur" data-v="nota" aria-pressed="${nota}">Nota yaz</button><button data-is="yazTur" data-v="gufte" aria-pressed="${!nota}">Güfte yaz</button></div>
      <p class="sol kk" style="margin-bottom:8px">${nota ? 'Nota adlarını sırayla yaz ya da tuşlara dokun. Her ad bir sekizliktir, tire (-) uzatır. "ince" ve "kalın" oktavı değiştirir. Perde adı da yazabilirsin: nevâ, hüseynî.' : 'Her mısrayı ayrı satıra yaz, kıtaların arasında boş satır bırak. Var olan eserlerin notalarından öğrendiği yürüyüşle, güftene en çok benzeyenlere bakarak yeni bir ezgi kurar.'}</p>
      <textarea class="ara yz" id="ymet" rows="${nota ? 3 : 7}" placeholder="${nota ? 'la sol la si la - do si do re ---' : 'Bir garip bülbül ağlar&#10;Gül dalında gün doğar'}" aria-label="${nota ? 'Notalar' : 'Güfte'}" autocapitalize="${nota ? 'off' : 'sentences'}" autocomplete="off" spellcheck="false">${k(y.metin)}</textarea>
      ${nota ? `<div class="tusl">${['do', 're', 'mi', 'fa', 'sol', 'la', 'si', '-', 'sus', 'ince', 'kalın', 'sil'].map(x => `<button data-is="yazTus" data-t="${x}"${x === '-' ? ' aria-label="Uzat"' : ''}>${x === '-' ? 'uzat' : x}</button>`).join('')}</div>` : ''}
      <div class="yaz3"><label>Makam<select id="ymk">${M.liste.slice().sort((a, b) => a.ad.localeCompare(b.ad, 'tr')).map(m => `<option value="${m.id}"${m.id === y.makam ? ' selected' : ''}>${m.ad}</option>`).join('')}</select></label><label>Usul<select id="yus">${Nota.USUL.filter(u => nota ? true : u.n && u.n * 8 / u.p <= 20).map(u => `<option value="${u.id}"${u.id === y.usul ? ' selected' : ''}>${u.ad}</option>`).join('')}</select></label><label>Hız<select id="yhz">${HIZ.map(h => `<option${h === y.tempo ? ' selected' : ''}>${h}</option>`).join('')}</select></label></div>
      <div id="yon"></div><div class="ikili" style="margin-top:14px">${nota ? `<button class="b" data-is="yazDinle">${ik('cal')}Dinle</button><button class="b ana" data-is="yazKur">Notaya dök</button>` : `<button class="b ana" data-is="yazKur" style="grid-column:1/-1">Ezgi kur</button>`}</div>`;
    const oku = () => { y.metin = $('#ymet').value; y.makam = $('#ymk').value; y.usul = $('#yus').value; y.tempo = +$('#yhz').value; if (nota) onizle(); }; for (const i of ['#ymet', '#ymk', '#yus', '#yhz']) $(i).addEventListener('input', oku); if (nota) onizle();
  };
  const onizle = () => { const y = U.yazi, e = $('#yon'), mk = M.by[y.makam], r = Beste.notaOku(y.metin, mk); if (!e) return; const hata = r.hatalar.length ? `<p class="not">Anlaşılmadı: ${r.hatalar.slice(0, 6).map(k).join(', ')}</p>` : ''; if (!r.notalar.length) { e.innerHTML = hata; return; } const en = Math.min(640, innerWidth) - 24; e.innerHTML = hata + `<div class="yaprak" style="min-height:0;margin-top:12px">${Porte.ciz({ notalar: r.notalar.map((n, i) => ({ b: n.b, u: n.u, h: n.p.h, oktav: n.p.oktav, ariza: n.p.ariza, sira: i, alt: M.HECE[n.p.h] })), ceyrek: 2, usul: Nota.usulBul(y.usul), baslar: [0], don: mk.don, en, sp: U.ayar.sp }).svg}</div>`; };
  IS.yazTur = b => { const y = U.yazi, z = U.yaziOteki && U.yaziOteki.tur === b.dataset.v ? U.yaziOteki : bos(b.dataset.v); if (b.dataset.v === y.tur) return; U.yaziOteki = y; z.makam = y.makam; delete z.id; U.yazi = z; U.ciz(); };
  IS.yazTus = b => { const t = $('#ymet'), x = b.dataset.t; let v = t.value; if (x === 'sil') v = v.replace(/\s*\S+\s*$/, v.trim().includes(' ') ? ' ' : ''); else if (x === '-') v = /-\s*$/.test(v) ? v.trimEnd() + '- ' : v.trimEnd() + ' - '; else v = (v && !/\s$/.test(v) ? v + ' ' : v) + x + ' '; t.value = v; t.dispatchEvent(new Event('input')); t.scrollTop = 1e5; if (/^(do|re|mi|fa|sol|la|si)$/.test(x)) { const r = Beste.notaOku(v, M.by[U.yazi.makam]).notalar, n = r[r.length - 1], h = U.rebapRast(); if (n) U.kisaCal([{ t: .02, d: .5, hz: h * Math.pow(2, n.p.icra / 53) }], Object.assign(U.sesAyar(h, null), { yanki: .1 })); } };
  IS.yazDinle = () => { const y = U.yazi, mk = M.by[y.makam], r = Beste.notaOku(y.metin, mk).notalar, h = U.rebapRast(), br = 30 / y.tempo; if (!r.length) return U.bildir('Önce birkaç nota yaz'); U.kisaCal(r.map((n, i) => ({ t: .1 + n.b * br, d: n.u * br, hz: h * Math.pow(2, n.p.icra / 53), bag: i % 4 !== 0 && n.u < 3 })), U.sesAyar(h, mk)); };

  /** Notalardan (ses kaydı olmadan) eser kurar ya da var olanı yeniler. */
  U.notadanEser = (no, mk, us, yazi, e, ek) => {
    const c = Beste.cozumYap(no, mk, us, yazi.tempo, U.rebapRast()), d = Rebap.denetim(c.notalar.map(n => ({ t: n.t, d: n.d, hz: c.rast * Math.pow(2, c.merdiven[n.i].yer / 53), bag: true })), c.sonNota, { titre: .4 }), T = Math.floor(c.sure * 100), f0 = new Float32Array(T), guc = new Float32Array(T); for (let t = 0; t < T; t++) { const q = d.k[t * 2] || 0; if (q > .03) { f0[t] = d.f[t * 2]; guc[t] = q; } }
    e = e || { id: Date.now().toString(36), tarih: Date.now(), ayar: { sade: 1, ses: 'ben' } }; Object.assign(e, { sure: c.sure, bas: 0, f0, guc, vurus: new Float32Array(T), adim: .01, c, oteki: [], ornek: null, elle: false, yazi }, ek); e.ayar.ses = 'ben'; e.surum = (e.surum || 0) + 1; U.izYap(e); return e;
  };
  /** Yazıdan eser üretir ya da var olanı yeniler. */
  U.yazidanKur = (y, e) => {
    if (y.tur === 'kitap') { const q = Ogren.kitap().eser.find(x => x.no === y.no && x.ad === y.ad) || Ogren.kitap().eser.find(x => x.ad === y.ad); return q ? U.notadanEser(Ogren.notalar(q), M.by[q.mk] || M.by[y.makam], Nota.usulBul(y.usul), y, e) : null; }
    const mk = M.by[y.makam], us = Nota.usulBul(y.usul), r = y.tur === 'nota' ? { notalar: Beste.notaOku(y.metin, mk).notalar, oteki: [] } : Beste.besteKur(y.metin, mk, us, y.tohum); if (!r || !r.notalar.length) return null;
    return U.notadanEser(r.notalar, mk, us, { tur: y.tur, metin: y.metin, makam: y.makam, usul: y.usul, tempo: y.tempo, tohum: y.tohum }, e, { oteki: r.oteki, ornek: r.ornek || null });
  };
  IS.yazKur = async b => {
    const y = U.yazi, var1 = y.tur === 'gufte' && !y.id && !(b && b.dataset.yine) ? Ogren.adBul(y.metin) : []; if (var1.length) return U.ac(U.bas2('Bu güftenin bestesi var') + `<p>Hazır eserler arasında aynı sözle başlayan ${var1.length > 1 ? var1.length + ' eser' : 'bir eser'} var. Bilinen ezgisini çalmak istersen onu aç.</p><div class="sec">${var1.slice(0, 4).map(e => `<button data-is="kitAc" data-no="${e.no}"><b>${k(e.ad)}</b><small>${k([e.mk ? M.by[e.mk].ad : e.mad, e.form, e.best].filter(Boolean).join(', '))}</small></button>`).join('')}</div><p><button class="b tam" data-is="yazKur" data-yine="1">Yine de yeni ezgi kur</button></p>`);
    const eski = y.id ? await Depo.eser(y.id) : null, e = U.yazidanKur(y, eski); if (!e) return U.bildir(y.tur === 'nota' ? 'Önce birkaç nota yaz' : 'Önce güfteyi yaz'); const ilk = y.metin.trim().split('\n')[0].trim();
    if (!e.ad) e.ad = y.tur === 'gufte' ? ilk.replace(/[,;:.!?]+$/, '').slice(0, 80) : 'Yazdığım nota, ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); await Depo.yaz(e); U.yazi = null; U.eser = e; U.kayitBlob = null; U.git('eser');
  };
  IS.baskaEzgi = async () => { const e = U.eser; U.cl.dur(); e.yazi.tohum = (e.yazi.tohum || 1) + 1; U.yazidanKur(e.yazi, e); await Depo.yaz(e); U.ciz(); IS.oynat(); };
})(self);
