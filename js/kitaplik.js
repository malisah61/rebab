/* Hazır eserler: kütüphanedeki ezgileri gösterir, çalar, eserlere ekler; benzeyen eserleri bulur. */
(function (g) {
  'use strict';
  const U = g.Uyg, { $, app, ik, k, IS } = U, M = g.Makam, HIZ = [44, 50, 56, 63, 72, 80, 88, 96, 108, 120];
  const makamAdi = e => e.mk ? M.by[e.mk].ad : e.mad, kucuk = s => s.toLocaleLowerCase('tr'), kunye = e => [makamAdi(e) + (e.form ? ' ' + kucuk(e.form) : ''), e.best].filter(Boolean).join(', ');
  const usulu = e => Nota.USUL.find(u => u.id === e.usul && u.n === e.n && u.p === e.p) || Nota.USUL.find(u => u.n === e.n && u.p === e.p) || Nota.usulBul('serbest');
  /** Kayıttaki "çeyrek vuruş" hızını uygulamanın hız basamaklarına oturtur. */
  const hizi = e => { let t = e.tempo || 72; while (t > 126) t /= 2; while (t < 42) t *= 2; return HIZ.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); };
  const tur = { hepsi: () => true, ilahi: e => /lâhî|Nefes|Tev|Tekb|Salâ|Şuğul|Durak|Mersiye|Tesbih|Selam/.test(e.form), turku: e => /ürk|Koşma|Oyun|Halk|Zeybek|Destan|Karşılama/.test(e.form), sarki: e => /Şarkı|semâî|Beste|Nakış|Köçekçe|Kâr/.test(e.form) };

  let ara = { q: '', mk: '', tur: 'ilahi' };
  IS.kitaplik = () => U.git('kitaplik');
  U.EKRAN.kitaplik = () => {
    const K = Ogren.kitap().eser, mks = [...new Set(K.map(e => e.mk).filter(Boolean))].map(id => M.by[id]).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    app.innerHTML = `<header class="bas"><button class="ik" data-is="git" data-e="eserler" aria-label="Geri">${ik('geri')}</button><h1>Hazır eserler</h1></header>
      <p class="sol kk">${K.length} eserin sözlü bölümü. Dokun, notasını gör, rebaptan dinle.</p>
      <div class="ad2" style="margin:10px 0">${[['ilahi', 'İlâhî'], ['turku', 'Türkü'], ['sarki', 'Şarkı'], ['hepsi', 'Hepsi']].map(x => `<button data-is="kitTur" data-v="${x[0]}" aria-pressed="${ara.tur === x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="kitara"><input class="ara" id="kq" type="search" placeholder="Eser ya da besteci ara" aria-label="Eser ara" value="${k(ara.q)}"><select class="ara" id="km" aria-label="Makam"><option value="">Her makam</option>${mks.map(m => `<option value="${m.id}"${m.id === ara.mk ? ' selected' : ''}>${m.ad}</option>`).join('')}</select></div><div class="sec" id="kl"></div>`;
    $('#kq').oninput = e => { ara.q = e.target.value; liste(); }; $('#km').onchange = e => { ara.mk = e.target.value; liste(); }; liste();
  };
  const liste = () => {
    const q = Ogren.duz(ara.q), l = Ogren.kitap().eser.filter(e => tur[ara.tur](e) && (!ara.mk || e.mk === ara.mk) && (!q || Ogren.duz(e.ad + e.best).includes(q))).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    $('#kl').innerHTML = l.length ? l.slice(0, 200).map(satir).join('') + (l.length > 200 ? `<p class="st sol">${l.length} eserin ilk 200’ü. Ötekiler için ara ya da makam seç.</p>` : '') : `<p class="st sol">Bu aramaya uyan eser yok.${ara.tur !== 'hepsi' ? ' "Hepsi"ni seçip yeniden bak.' : ''}</p>`;
  };
  const satir = (e, ek) => `<button data-is="kitAc" data-no="${e.no}"><b>${k(e.ad)}</b><small>${k(typeof ek === 'string' ? ek : kunye(e))}</small></button>`;
  IS.kitTur = b => { ara.tur = b.dataset.v; U.ciz(); };

  // ---- bir eserin notası ----
  IS.kitAc = b => {
    const e = Ogren.kitap().eser[+b.dataset.no], no = Ogren.notalar(e), u = usulu(e), mk = M.by[e.mk] || M.by.ussak, en = Math.min(640, innerWidth) - 40; KisaSes.sus();
    U.ac(U.bas2(k(e.ad)) + `<p class="sol">${k(kunye(e))}. ${k(e.uad)}, ${e.n}/${e.p}.</p><div class="yaprak" style="min-height:0">${Porte.ciz({ notalar: no.map((n, i) => ({ b: n.b, u: n.u, h: n.p.h, oktav: n.p.oktav, ariza: n.p.ariza, sira: i, alt: M.HECE[n.p.h] })), ceyrek: 2, usul: u, baslar: [0], don: mk.don, en, sp: U.ayar.sp }).svg}</div>
      <div class="ikili" style="margin-top:14px"><button class="b" data-is="kitDinle" data-no="${e.no}">${ik('cal')}Dinle</button><button class="b ana" data-is="kitEkle" data-no="${e.no}">Eserlerime ekle</button></div><p class="sol kk">Ekleyince yavaşlatır, bölümü döngüye alır, tel üzerinde parmak yerini görürsün. Sözler notada yok.</p>`); U.kagitKapandi = () => KisaSes.sus();
  };
  IS.kitDinle = async b => {
    if (KisaSes.zaman() && b.dataset.cal) { KisaSes.sus(); delete b.dataset.cal; b.innerHTML = ik('cal') + 'Dinle'; return; } const e = Ogren.kitap().eser[+b.dataset.no], mk = M.by[e.mk], h = U.rebapRast(), br = 30 / hizi(e), t0 = Ogren.notalar(e)[0].b;
    b.dataset.cal = 1; b.innerHTML = ik('dur') + 'Durdur'; await U.kisaCal(Ogren.notalar(e).filter(n => (n.b - t0) * br < 60).map((n, i) => ({ t: .1 + (n.b - t0) * br, d: n.u * br, hz: h * Math.pow(2, n.p.icra / 53), bag: i % 4 !== 0 && n.u < 3 })), U.sesAyar(h, mk));
  };
  IS.kitEkle = async b => {
    const e = Ogren.kitap().eser[+b.dataset.no], mk = M.by[e.mk] || M.by.ussak, u = usulu(e), y = { tur: 'kitap', no: e.no, ad: e.ad, makam: mk.id, usul: u.id, tempo: hizi(e) }, es = U.notadanEser(Ogren.notalar(e), mk, u, y, null); es.ad = e.ad; es.kunye = kunye(e); await Depo.yaz(es); KisaSes.sus(); U.eser = es; U.kayitBlob = null; U.git('eser');
  };

  // ---- benzeyenler ----
  /** Eser ekranının altındaki bölüm: kurulan ezgi kimlerden öğrendi, çıkarılan ezgi neye benziyor. */
  U.benzerCiz = async () => {
    const e = U.eser, kap = $('#benzer'); if (!e || !kap || !e.c || e.c.bos) return; const y = e.yazi;
    if (y && y.tur === 'kitap') { kap.innerHTML = e.kunye ? `<p class="sol kk">${k(e.kunye)}. Notası SymbTr derlemesinden.</p>` : ''; return; }
    if (e.ornek) { const o = e.ornek, K = Ogren.kitap().eser, bul = x => K.find(q => q.no === x.no && q.ad === x.ad) || K.find(q => q.ad === x.ad); const a = bul(o.kalip), b = bul(o.seyir); kap.innerHTML = `<h3>Bu ezgi neye benziyor</h3><p class="sol kk">Perdeden perdeye geçişleri ${o.eser} ${k(kucuk(M.by[y.makam].ad))} eserden öğrendi. Örnek aldığı iki eser, dokununca notasını görürsün:</p><div class="sec">${a ? satir(a, 'Ritmi buna benziyor. ' + kunye(a)) : ''}${b && b !== a ? satir(b, 'Seyri buna benziyor. ' + kunye(b)) : ''}</div>`; return; }
    await new Promise(r => setTimeout(r, 350)); if (U.eser !== e || !$('#benzer')) return; const no = e.c.notalar.filter(n => !n.carpma).map(n => e.c.merdiven[n.i].nota); if (no.length < 16) return;
    const l = Ogren.benzer(no, M.by[e.c.makam]).filter(x => x.oran >= .4 + 5 / x.boy).slice(0, 3); if (!l.length) { $('#benzer').innerHTML = ''; return; } const kesin = l[0].oran >= .52 + 6 / l[0].boy;
    $('#benzer').innerHTML = `<h3>${kesin ? 'Bu ezginin notası hazır eserlerde var gibi' : 'Benzeyen eserler'}</h3><p class="sol kk">${kesin ? 'Çıkan notayı basılı notayla karşılaştırabilirsin.' : 'Ezgisi en yakın hazır eserler.'}</p><div class="sec">${l.map(x => satir(x.e, `%${Math.round(x.oran * 100)} benzer. ` + kunye(x.e))).join('')}</div>`;
  };
})(self);
