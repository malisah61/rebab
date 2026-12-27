/* Uygulamanın çatısı: gezinme, arka plan işleri, eser listesi, yeni eser çözme. */
(function (g) {
  'use strict';
  const $ = (s, k) => (k || document).querySelector(s), app = $('#app'), alt = $('#alt'), kagit = $('#kagit'), M = g.Makam, k = Disa.kacis;
  M.modelYukle(g.MAKAM_MODEL);
  const IK = {
    geri: '<path d="M15 5l-7 7 7 7"/>', cark: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>', paylas: '<path d="M12 15V4M8 7.5L12 4l4 3.500M6 12v7h12v-7"/>', kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
    cal: '<path d="M8 5.500v13l11-6.500z"/>', dur: '<path d="M8 6h2.500v12H8zM13.500 6H16v12h-2.500z"/>', dongu: '<path d="M5 11V9a3 3 0 013-3h11l-3-3M19 13v2a3 3 0 01-3 3H5l3 3"/>', mik: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/>', bas: '<path d="M6 6v12M18 6l-8 6 8 6z"/>',
    defter: '<path d="M6 4h12v16H6zM9 8.500h6M9 12h6M9 15.500h4"/>', makam: '<path d="M4 18V9m4 9V6m4 12v-5m4 5V8m4 10v-7"/>', akort: '<path d="M8 3v7a4 4 0 008 0V3M12 14v7"/>', ac: '<path d="M4 7l5 5-5 5" transform="translate(-1 -1) scale(.8)"/>', dosya: '<path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15" r="2.500"/>', ara: '<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>', kalem: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>'
  };
  const ik = (a, c) => `<svg class="i${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${IK[a]}</svg>`;
  const say = (v, b) => v.toFixed(b === undefined ? 1 : b).replace('.', ','), dk = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const VARS = { duzen: 'tek', teller: { tek: [-22, -44, -75], uc: [31, 9, -22] }, ahenk: 5, ince: 0, oktav: 0, telBoyu: 33, yazi: 'nota', sp: 7.4, tema: 'oto', yanki: true, tini: null, tiniSec: 'kayit', uslup: 'nota', tel: true };

  const U = g.Uyg = {
    $, app, kagit, ik, say, dk, k, IS: {}, ekran: 'eserler', eser: null, ayar: Depo.ayar(VARS), IK,
    ayarYaz() { Depo.ayarYaz(U.ayar); },
    bildir(t, sn) { const b = $('#bildirim'); b.textContent = t; b.classList.add('on'); clearTimeout(U.bz); U.bz = setTimeout(() => b.classList.remove('on'), (sn || 3) * 1000); },
    ekranAcik(v) { if (g.Android && g.Android.ekranAcik) g.Android.ekranAcik(!!v); else if (v && navigator.wakeLock) navigator.wakeLock.request('screen').then(x => { U.kilit = x; }).catch(() => { }); else if (!v && U.kilit) { U.kilit.release().catch(() => { }); U.kilit = null; } },
    tema() { const t = U.ayar.tema, gece = t === 'gece' || (t === 'oto' && matchMedia('(prefers-color-scheme:dark)').matches); document.documentElement.dataset.tema = gece ? 'gece' : 'gunduz'; const m = $('meta[name=theme-color]'); m.content = gece ? '#10211d' : '#dce7de'; if (g.Android && g.Android.cubuk) g.Android.cubuk(m.content, !gece); },
    // ---- arka plan işçisi ----
    async isci() {
      if (U._isci) return U._isci; const ad = ['ezgi', 'makam', 'makam-model', 'ezgiler', 'ogren', 'nota', 'analiz', 'ornek', 'rebap', 'kaydir', 'isci'], ks = await Promise.all(ad.map(a => fetch('js/' + a + '.js').then(r => r.text())));
      const w = new Worker(URL.createObjectURL(new Blob([ks.join('\n;\n')], { type: 'text/javascript' }))); w.bek = new Map(); w.no = 0;
      w.onmessage = e => { const { no, ilerle, sonuc, hata } = e.data, b = w.bek.get(no); if (!b) return; if (ilerle !== undefined) { b.ilerle && b.ilerle(ilerle); return; } w.bek.delete(no); hata ? b.red(new Error(hata)) : b.ok(sonuc); };
      w.onerror = e => { for (const b of w.bek.values()) b.red(new Error(e.message || 'işçi')); w.bek.clear(); U._isci = null; }; return U._isci = w;
    },
    async is(ad, v, ilerle, aktar) { const w = await U.isci(); return new Promise((ok, red) => { const no = ++w.no; w.bek.set(no, { ok, red, ilerle }); w.postMessage({ no, is: ad, v }, aktar || []); }); },
    isiKes() { if (U._isci) { U._isci.terminate(); for (const b of U._isci.bek.values()) b.red(new Error('iptal')); U._isci = null; } },
    // ---- kâğıt (alt pencere) ----
    ac(html, sinif) { kagit.className = sinif || ''; kagit.innerHTML = `<div class="kg">${html}</div>`; if (!kagit.open) kagit.showModal(); kagit.scrollTop = 0; },
    kapat() { if (kagit.open) kagit.close(); },
    bas2(t) { return `<div class="bas"><h2>${t}</h2><button class="ik" data-is="kapat" aria-label="Kapat">${ik('kapat')}</button></div>`; },
    git(e, v) { U.kapat(); KisaSes.sus(); if (U.ekran === 'eser' && e !== 'eser') U.eserBirak(); if (U.ekran === 'akort' && e !== 'akort') U.akortDur(); U.ekran = e; U.veri = v; document.body.className = e === 'eser' ? 'eserde' + (U.ayar.tel ? '' : ' telsiz') : ''; U.ciz(); scrollTo(0, 0); },
    ciz() { alt.innerHTML = ['eserler', 'makamlar', 'makam', 'akort'].includes(U.ekran) ? [['eserler', 'Eserler', 'defter'], ['makamlar', 'Makamlar', 'makam'], ['akort', 'Akort', 'akort']].map(x => `<button data-is="git" data-e="${x[0]}"${U.ekran === x[0] || (U.ekran === 'makam' && x[0] === 'makamlar') ? ' aria-current="page"' : ''}>${ik(x[2])}${x[1]}</button>`).join('') : ''; U.EKRAN[U.ekran](); },
    EKRAN: {},
    // ---- rebabın telleri ----
    teller() { return U.ayar.teller[U.ayar.duzen]; },
    rebapRast() { return M.AHENK[U.ayar.ahenk].rast / 2 * Math.pow(2, U.ayar.ince / 1200 + (U.ayar.oktav || 0)); },
    /** Notanın çalınacağı tel ve parmağın üst eşikten uzaklığı (tel boyuna oran). */
    telYeri(koma) { const t = U.teller(); let s = 0; if (U.ayar.duzen === 'uc' || koma < t[0] - .6) { let e = -1; t.forEach((a, i) => { if (a <= koma + .6 && (e < 0 || a > t[e])) e = i; }); s = e < 0 ? t.indexOf(Math.min(...t)) : e; } const f = Math.max(0, koma - t[s]); return { tel: s, oran: 1 - Math.pow(2, -f / 53), alti: koma < Math.min(...t) - .6 }; },
    telSvg(perdeler, mk, etiket) {
      const t = U.teller(), W = 360, H = 74, n = t.length, sol = 46, en = W - sol - 6, enk = .655, X = o => sol + o / enk * en, tek = U.ayar.duzen === 'tek', y = i => tek ? [29, 65, 71][i] : 14 + i * 23, p = [];
      t.forEach((a, i) => { const dm = tek && i > 0 ? ' dm' : ''; p.push(`<path class="tl${dm}" d="M${sol} ${y(i)}H${W}"/><path class="tl y${dm}" d="M${sol} ${y(i) - 1.6}H${W}M${sol} ${y(i) + 1.6}H${W}"/>`); if (!tek || !i) p.push(`<text x="${sol - 24}" y="${y(i) + 4}">${M.perdeAdi(a)}</text>`); });
      p.push(`<path class="es" d="M${sol} ${y(0) - 9}V${y(n - 1) + (tek ? 4 : 9)}"/>`); const son = [-99, -99, -99];
      for (const q of perdeler) { const r = U.telYeri(q.koma); if (r.alti || r.oran > enk) continue; if (r.oran < .004) continue; const x = X(r.oran), kr = mk && ((q.nota - mk.karar.koma) % 53 === 0), gc = mk && ((q.nota - mk.guclu.koma) % 53 === 0); p.push(`<path class="pr${kr ? ' kr' : gc ? ' gc' : ''}" d="M${x.toFixed(1)} ${y(r.tel) - 6}v12"/>`); if (etiket !== false && (tek ? r.tel === 0 : true) && x - son[r.tel] > (tek ? 17 : 25)) { son[r.tel] = x; p.push(`<text x="${x.toFixed(1)}" y="${tek ? y(0) - 11 : y(r.tel) - 7.500}">${M.HECE[q.h]}</text>`); } }
      p.push(`<g class="py" hidden><circle class="parmak" r="6.500"/><text class="py" y="${tek ? 23 : 0}"></text></g>`); return { svg: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Rebabın telleri ve parmak yerleri">${p.join('')}</svg>`.replace(' preserveAspectRatio="none"', ''), X, y, tek };
    },
    telGoster(kap, sv, koma) { const e = kap.querySelector('g.py'); if (!e) return; if (koma === null) { e.setAttribute('hidden', ''); return; } const r = U.telYeri(koma); if (r.alti) { e.setAttribute('hidden', ''); return; } e.removeAttribute('hidden'); const o = Math.min(.655, r.oran); e.setAttribute('transform', `translate(${sv.X(o).toFixed(1)} ${sv.y(r.tel)})`); const t = e.querySelector('text'), s = r.oran < .004 ? 'boş' : say(r.oran * U.ayar.telBoyu) + ' cm'; if (sv.tek && t.textContent !== s) t.textContent = s; },
    // ---- rebabın gerçek sesi ----
    bankaNo() { const a = U.ayar; return a.tiniSec === 'ben' && a.tini && a.tini.sesler ? 'ben' + a.tini.no : 'kayit'; },
    /** Çalınacak rebabın ses bankası: uygulamayla gelen kayıt ya da kullanıcının kendi rebabı. */
    async banka() {
      const no = U.bankaNo(); if (!U._bk || U._bk.no !== no) { let b = null; try { b = no === 'kayit' ? await fetch('ses/rebap.bin').then(r => r.ok ? r.arrayBuffer() : null).then(x => x && Ornek.oku(x)) : await Depo.ses('rebabim').then(x => x && (x.ses ? x : Ornek.oku(x))); } catch (e) { } if (!b && no !== 'kayit') { U.ayar.tiniSec = 'kayit'; U.ayarYaz(); return U.banka(); } U._bk = { no, b }; }
      return U._bk;
    },
    async bankaVer() { const k = await U.banka(), w = await U.isci(); if (w.banka !== k.no) { w.banka = k.no; await U.is('banka', { no: k.no, b: k.b }); } return k.no; },
    sesAyar(rast, mk) { const f = kk => rast * Math.pow(2, kk / 53), dem = mk ? [mk.karar.koma, mk.guclu.koma].map(x => { let y = x; while (f(y) > 260) y -= 53; while (f(y) < 70) y += 53; return f(y); }) : []; return { teller: dem, yanki: U.ayar.yanki ? .2 : 0 }; },
    /** Kısa nağme çalar: [{t,d,hz,bag}] */
    async kisaCal(notalar, ses, tekrar) { const { b } = await U.banka(); let s = 0; for (const n of notalar) s = Math.max(s, n.t + n.d); const r = Rebap.cal(Rebap.denetim(notalar, s, { titre: b ? 0 : 1 }), Object.assign({ banka: b }, ses)); return KisaSes.cal(r.L, r.R, r.sr, tekrar); }
  };
  U.IS.git = b => U.git(b.dataset.e); U.IS.kapat = () => U.kapat(); U.IS.ayarlar = () => U.ayarlarAc();

  // ---- tel çizgisi: ezginin at kılı demeti gibi çizilmiş hâli ----
  U.telYolu = (no, W, H, pay, sinir) => { if (!no.length) return ''; const y = no.map(n => n.y), a = sinir ? sinir[0] : Math.min(...y), b = sinir ? sinir[1] : Math.max(...y), t0 = no[0].t, t1 = no[no.length - 1].t + no[no.length - 1].d, X = t => (t - t0) / (t1 - t0 || 1) * W, Y = v => H - pay - (v - a) / (b - a || 1) * (H - 2 * pay); let d = `M0 ${Y(y[0]).toFixed(1)}`; no.forEach((n, i) => { const x0 = X(n.t), x1 = X(n.t + n.d), s = no[i + 1], g2 = Math.min(6, (x1 - x0) * .35); d += `L${(x1 - g2).toFixed(1)} ${Y(n.y).toFixed(1)}`; if (s) { const xs = X(s.t); d += `C${x1.toFixed(1)} ${Y(n.y).toFixed(1)} ${xs.toFixed(1)} ${Y(s.y).toFixed(1)} ${(xs + g2).toFixed(1)} ${Y(s.y).toFixed(1)}`; } else d += `L${W} ${Y(n.y).toFixed(1)}`; }); return d; };
  const demet = d => `<path class="a" d="${d}"/><path class="b1" d="${d}" transform="translate(0 1.700)"/><path class="b2" d="${d}" transform="translate(0 -1.700)"/>`;
  U.demet = demet;

  // ---- Eserler ----
  const ORN = [[0, 2, 9], [2, 1, 0], [3, 1, 9], [4, 2, 16.2], [6, 2, 9], [8, 2, 22], [10, 1, 16.2], [11, 1, 22], [12, 4, 31], [16, 2, 31], [18, 1, 40], [19, 1, 31], [20, 2, 22], [22, 2, 16.2], [24, 1, 22], [25, 1, 16.2], [26, 6, 9]];
  const ORN2 = [...ORN, [32, 2, 31], [34, 1, 31], [35, 1, 40], [36, 2, 44], [38, 2, 40], [40, 1, 31], [41, 1, 40], [42, 1, 31], [43, 1, 22], [44, 4, 31], [48, 1, 40], [49, 1, 31], [50, 1, 22], [51, 1, 16.2], [52, 2, 22], [54, 2, 16.2], [56, 1, 9], [57, 1, 16.2], [58, 1, 9], [59, 1, 0], [60, 4, 9]];
  const nagme = (o, br, rast) => o.map(([b, u, kk], i) => ({ t: .15 + b * br, d: u * br * (u >= 4 ? .92 : 1), hz: rast * Math.pow(2, kk / 53), bag: i % 3 !== 0 && u < 4 }));
  U.EKRAN.eserler = async () => {
    const l = (await Depo.hepsi()).sort((a, b) => b.tarih - a.tarih); if (U.ekran !== 'eserler') return;
    app.innerHTML = `<header class="bas"><h1>Rebabî</h1><button class="ik" data-is="ayarlar" aria-label="Ayarlar">${ik('cark')}</button></header>
      <section class="giris"><p>${l.length ? '' : 'Bir ilâhî ya da şarkı seç. Notasını, makamını ve kararını çıkarır, sana rebap sesiyle çalar.'}</p><div class="ikili"><button class="b ana" data-is="dosyaSec">${ik('dosya')}Şarkı seç</button><button class="b" data-is="kayitAc">${ik('mik')}Sesi kaydet</button><button class="b" data-is="yazAc">${ik('kalem')}Yazarak ekle</button><button class="b" data-is="kitaplik">${ik('defter')}Hazır eserler</button></div></section>
      ${l.length ? `<ul class="eserler">${l.map(e => `<li><button data-is="eserAc" data-id="${e.id}"><b>${k(e.ad)}</b><span>${e.c && !e.c.bos ? k(M.by[e.c.makam].ad) + ', ' : ''}${dk(e.sure)}</span><svg class="t" viewBox="0 0 104 44" preserveAspectRatio="none" aria-hidden="true">${e.iz ? demet(e.iz) : ''}</svg></button></li>`).join('')}</ul>` : tanit()}
      ${Depo.kalici ? '' : '<p class="not">Bu tarayıcı kalıcı kayda izin vermiyor. Uygulamayı kapatınca eserler silinir.</p>'}`;
  };
  const tanit = () => { const no = ORN.map(([t, d, y]) => ({ t, d, y })), Y = v => 116 - v / 40 * 100, ciz = [[0, 'rast'], [9, 'dügâh'], [16.2, 'segâh'], [22, 'çârgâh'], [31, 'nevâ'], [40, 'hüseynî']]; return `<section class="tanit"><h2>Rebabın sesi</h2><p class="sol">Uşşakta kısa bir nağme. Dokun, dinle.</p><svg class="t" viewBox="0 0 360 132" aria-hidden="true">${ciz.map(c => `<path class="${c[0] === 9 ? 'kr' : 'h'}" d="M52 ${Y(c[0])}H360"/><text x="0" y="${Y(c[0]) + 4}">${c[1]}</text>`).join('')}<g transform="translate(56 0)">${demet(U.telYolu(no, 300, 132, 16, [0, 40]))}<circle class="no" r="5.500" hidden cx="0" cy="0"/></g></svg><div class="ikili"><button class="b" data-is="tanitCal">${ik('cal')}Rebabı dinle</button><button class="b" data-is="ornekAc">Örnek eser aç</button></div></section>`; };
  U.IS.tanitCal = async () => {
    const br = .4, n = nagme(ORN, br, 293.665 / 2); await U.kisaCal(n, U.sesAyar(293.665 / 2, M.by.ussak)); const c = $('.tanit circle'), T = 32 * br; if (!c) return; c.removeAttribute('hidden');
    const dn = () => { const t = KisaSes.zaman() - .15 - .02, c2 = $('.tanit circle'); if (!c2 || t > T || !KisaSes.zaman()) { c2 && c2.setAttribute('hidden', ''); return; } const b = Math.max(0, t / br), i = ORN.findIndex((o, j) => b < o[0] + o[1] || j === ORN.length - 1); c2.setAttribute('cx', b / 32 * 300); c2.setAttribute('cy', 116 - ORN[i][2] / 40 * 100); requestAnimationFrame(dn); }; dn();
  };
  U.IS.ornekAc = async () => { const { b } = await U.banka(), br = .4, rast = 293.665 / 2, n = nagme(ORN2, br, rast), d = Rebap.denetim(n, 64 * br + .3, { titre: b ? 0 : 1 }), r = Rebap.cal(d, Object.assign({ banka: b }, U.sesAyar(rast, M.by.ussak))); KisaSes.sus(); await U.coz(new Blob([Rebap.wav(r.L, r.R, r.sr)], { type: 'audio/wav' }), 'Uşşak nağme (örnek)'); };

  // ---- Yeni eser ----
  const dosya = $('#dosya');
  U.IS.dosyaSec = () => { dosya.accept = 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac,.amr,.3gp,.mp4,.webm'; U.dosyaIs = f => U.coz(f, temizAd(f.name)); dosya.value = ''; dosya.click(); };
  dosya.onchange = () => { const f = dosya.files[0]; if (f && U.dosyaIs) U.dosyaIs(f); };
  const temizAd = s => { s = (s || '').replace(/\.[^.]{1,5}$/, '').replace(/_+/g, ' ').replace(/[\[(][^\])]*(official|resmi|video|audio|lyric|sözleri|hd|4k|kbps|mp3)[^\])]*[\])]/gi, '').replace(/\s+/g, ' ').trim(); return s && !/^(msf|document|audio|video|content)?[:\s-]*\d*$/i.test(s) ? s : 'Adsız eser'; };
  const sureOku = b => new Promise(ok => { const a = new Audio(), u = URL.createObjectURL(b), bit = v => { URL.revokeObjectURL(u); ok(v); }; a.preload = 'metadata'; a.onloadedmetadata = () => { if (a.duration === Infinity) { a.currentTime = 1e7; a.ontimeupdate = () => bit(a.duration === Infinity ? 0 : a.duration); setTimeout(() => bit(0), 2500); } else bit(a.duration || 0); }; a.onerror = () => bit(0); a.src = u; setTimeout(() => bit(0), 6000); });
  U.sesOku = async (b, sr) => {
    const buf = await b.arrayBuffer(), O = g.OfflineAudioContext || g.webkitOfflineAudioContext; let c; try { c = new O(2, sr, sr); } catch (e) { c = new O(2, 44100, 44100); }
    const a = await new Promise((ok, red) => { const p = c.decodeAudioData(buf, ok, red); if (p && p.catch) p.catch(red); }); return a;
  };
  const MP3 = b => /mpeg|mp3/i.test(b.type) || /\.mp3$/i.test(b.name || '');
  const ENUZUN = 10 * 60, ENACIK = 25 * 60;
  U.coz = async (blob, ad, sec) => {
    U.isiKes(); U.cozNo = (U.cozNo || 0) + 1; const no = U.cozNo; U.git('coz', { ad }); const asama = (t, p) => { if (U.cozNo !== no || U.ekran !== 'coz') return; const e = $('.coz .p'), y = $('.coz .dolu'); if (e) e.textContent = t; if (y) y.style.strokeDashoffset = 340 * (1 - p); };
    try {
      asama('Ses dosyası açılıyor', .02); const sure = await sureOku(blob); let bas = 0, son = 0, parca = blob;
      if (sure > ENACIK && !MP3(blob)) throw new Error('uzundosya'); if (sure > ENUZUN && !sec) { U.git('eserler'); return uzunSor(blob, ad, sure); }
      if (sec) { bas = sec.bas; son = Math.min(sure, bas + ENUZUN); if (MP3(blob)) { const h = blob.size / sure; parca = blob.slice(Math.floor(h * bas), Math.ceil(h * son), blob.type); } }
      let a; try { a = await U.sesOku(parca, 16000); } catch (e) { throw new Error('acilamadi'); }
      if (U.cozNo !== no) return; let L = a.getChannelData(0), R = a.numberOfChannels > 1 ? a.getChannelData(1) : null; if (sec && parca === blob) { const p = Math.floor(bas * a.sampleRate), q = Math.floor(son * a.sampleRate); L = L.slice(p, q); R = R && R.slice(p, q); } else { L = L.slice(); R = R && R.slice(); }
      let t2 = 0; for (let i = 0; i < L.length; i += 11) t2 = Math.max(t2, Math.abs(L[i])); if (t2 < .002) throw new Error('sessiz'); if (L.length < a.sampleRate * 2) throw new Error('kisa');
      asama('Ezgi aranıyor', .08); const e = await U.is('ezgi', { L, R, sr: a.sampleRate }, p => asama('Ezgi aranıyor', .08 + .8 * p), R ? [L.buffer, R.buffer] : [L.buffer]);
      asama('Makam ve notalar çıkarılıyor', .92); const es = { id: Date.now().toString(36), ad, tarih: Date.now(), sure: e.f0.length * e.adim, bas: sec && parca === blob ? bas : 0, f0: e.f0, guc: e.guc, vurus: e.vurus, adim: e.adim, ayar: { sade: 1 } };
      es.c = await U.is('analiz', { f0: es.f0, guc: es.guc, vurus: es.vurus, adim: es.adim, ayar: es.ayar }); if (es.c.bos) throw new Error('ezgiyok');
      if (U.cozNo !== no) return; U.izYap(es); asama('Kaydediliyor', .98); const sesli = sec && parca !== blob ? parca : blob; await Depo.yaz(es); let sesYok = false; try { await Depo.sesYaz(es.id, new Blob([sesli], { type: blob.type })); } catch (h) { sesYok = true; }
      if (U.cozNo !== no) return; U.eser = es; U.kayitBlob = sesli; U.git('eser'); if (sesYok) U.bildir('Yer kalmadığı için ses dosyası saklanamadı. Notalar kaydedildi.', 5);
    } catch (h) {
      if (h.message === 'iptal' || U.cozNo !== no) return; console.error(h); U.git('eserler');
      U.ac(U.bas2('Bu ses çözülemedi') + `<p>${{ acilamadi: 'Telefon bu dosya türünü açamadı. MP3, M4A ya da WAV olarak dene.', sessiz: 'Dosyada duyulur bir ses yok.', uzundosya: 'Bu dosya 25 dakikadan uzun. MP3 ise istediğin bölümü seçebilirsin; bu türde önce kısaltman gerekir.', kisa: 'Kayıt çok kısa. En az birkaç saniyelik ezgi gerekli.', ezgiyok: 'Belirgin bir ezgi bulunamadı. Sesin daha açık duyulduğu bir kayıt dene.' }[h.message] || 'Beklenmeyen bir hata oldu. Daha kısa bir bölümle yeniden dene.'}</p><p><button class="b ana tam" data-is="dosyaSec">Başka dosya seç</button></p>`);
    }
  };
  const uzunSor = (blob, ad, sure) => { U.uzun = { blob, ad, sure }; const m = Math.max(0, Math.floor(sure - ENUZUN)); U.ac(U.bas2('Kayıt uzun') + `<p>${k(ad)} ${dk(sure)} sürüyor. Bir seferde 10 dakika çözülür. Nereden başlasın?</p><div class="buyuk" id="uzy">0:00</div><input type="range" id="uzb" min="0" max="${m}" step="5" value="0" aria-label="Başlangıç"><p><button class="b ana tam" data-is="uzunCoz">Bu bölümü çöz</button></p>`); $('#uzb').oninput = e => { $('#uzy').textContent = dk(+e.target.value); e.target.style.setProperty('--d', e.target.value / m * 100 + '%'); }; };
  U.IS.uzunCoz = () => { const u = U.uzun; U.coz(u.blob, u.ad, { bas: +$('#uzb').value }); };
  U.izYap = e => { const n = e.c.notalar.filter(x => !x.carpma), m = n.length > 90 ? n.filter((_, i) => i % Math.ceil(n.length / 90) === 0) : n; e.iz = U.telYolu(m.map(x => ({ t: x.t, d: x.d, y: e.c.merdiven[x.i].koma })), 104, 44, 5); };
  U.EKRAN.coz = () => { const d = 'M0 45C40 45 40 20 80 20S130 62 170 62 220 30 260 30 300 45 340 45'; app.innerHTML = `<section class="coz"><h1 class="ad">${k(U.veri.ad)}</h1><svg class="t" viewBox="0 0 340 90" aria-hidden="true"><path class="g" d="${d}" style="stroke-width:1"/><path class="a dolu" pathLength="340" stroke-dasharray="340" style="stroke-dashoffset:340;stroke:var(--surh);stroke-width:2.500;transition:stroke-dashoffset .25s" d="${d}"/></svg><p class="p" role="status">Ses dosyası açılıyor</p><p><button class="b" data-is="cozIptal">Vazgeç</button></p></section>`; };
  U.IS.cozIptal = () => { U.cozNo++; U.isiKes(); U.git('eserler'); };
  U.IS.eserAc = async b => { const e = await Depo.eser(b.dataset.id); if (!e) return; U.eser = e; U.kayitBlob = await Depo.ses(e.id); U.git('eser'); };
  g.gelenSes = async (yol, ad) => { try { const r = await fetch(yol), b = await r.blob(); U.coz(b, temizAd(ad)); } catch (e) { U.bildir('Paylaşılan dosya açılamadı'); } };

  g.duraklat = () => { if (U.dinleyici) U.birlikteDur(true); if (U.cl) U.cl.dur(); KisaSes.sus(); if (U.akortD) { U.akortDur(); U.ciz(); } };

  // ---- Mikrofonla kayıt ----
  U.mikHata = e => { U.ac(U.bas2('Mikrofon açılamadı') + `<p>${/NotAllowed|Permission|denied/i.test(e.name + e.message) ? 'Mikrofon izni verilmemiş. Telefonun ayarlarından Rebabî için mikrofona izin ver, sonra yeniden dene.' : 'Bu cihazda mikrofona ulaşılamadı. Başka bir uygulama kullanıyorsa kapatıp yeniden dene.'}</p>`); };
  U.IS.kayitAc = async () => { const r = new Canli.Kaydedici(); try { await r.basla(); } catch (e) { return U.mikHata(e); } U.kaydedici = r; U.git('kayit'); U.ekranAcik(true); };
  U.EKRAN.kayit = () => {
    app.innerHTML = `<section class="coz"><h1>Dinliyorum</h1><p class="sol">Şarkıyı hoparlörden çal, sen oku ya da rebabını çal. Telefonu sese yakın tut.</p><svg class="t" viewBox="0 0 340 90" aria-hidden="true"><g id="kt"></g></svg><p class="buyuk" id="ks">0:00</p><div class="ikili"><button class="b" data-is="kayitSil">Vazgeç</button><button class="b ana" data-is="kayitBitir">Bitir ve çöz</button></div></section>`; let sv = 0; const dn = () => { const r = U.kaydedici, kt = $('#kt'); if (!r || !r.an || !kt) return; const s = (Date.now() - r.t0) / 1000; $('#ks').textContent = dk(s); sv += (r.seviye() - sv) * .3; const f = s * 9; let d = 'M0 45'; for (let x = 0; x <= 340; x += 6) d += `L${x} ${(45 + Math.sin(x / 340 * Math.PI) * Math.sin(x / 19 + f) * sv * 34).toFixed(1)}`; kt.innerHTML = demet(d); if (s > ENUZUN) return U.IS.kayitBitir(); requestAnimationFrame(dn); }; dn();
  };
  U.IS.kayitSil = () => { U.kaydedici && U.kaydedici.birak(); U.kaydedici = null; U.ekranAcik(false); U.git('eserler'); };
  U.IS.kayitBitir = async () => { const r = U.kaydedici; if (!r) return; U.kaydedici = null; U.ekranAcik(false); const b = await r.bitir(), t = new Date(); U.coz(b, 'Kayıt ' + t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ' + t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')); };

  // ---- olaylar ----
  document.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if (b && !b.disabled) { const f = U.IS[b.dataset.is]; if (f) f(b, e); return; } if (e.target === kagit) U.kapat(); });
  kagit.addEventListener('close', () => { U.kagitKapandi && U.kagitKapandi(); U.kagitKapandi = null; });
  document.addEventListener('input', e => { if (e.target.type === 'range') { const r = e.target; r.style.setProperty('--d', (r.value - r.min) / (r.max - r.min || 1) * 100 + '%'); } });
  g.geri = () => { if (kagit.open) { U.kapat(); return true; } if (U.ekran === 'eser') { if (U.donguSec) { U.IS.dongu(); return true; } U.git('eserler'); return true; } if (U.ekran === 'coz') { U.IS.cozIptal(); return true; } if (U.ekran === 'kayit') { U.IS.kayitSil(); return true; } if (U.ekran === 'makam') { U.git('makamlar'); return true; } if (U.ekran === 'yaz') { U.git('eserler'); return true; } if (U.ekran !== 'eserler') { U.git('eserler'); return true; } return false; };
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { U.tema(); if (U.ekran === 'eser') U.ciz(); });
  addEventListener('unhandledrejection', e => console.error(e.reason));
  U.basla = () => { U.tema(); U.git('eserler'); if (g.Android && g.Android.hazir) g.Android.hazir(); else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); };
})(self);
