/* Dışa aktarma: PDF, resim, MusicXML, ses. Android'de paylaşma penceresi, webde paylaş/indir. */
(function (g) {
  'use strict';
  const kacis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let yazilar = null;
  const b64 = b => { let s = ''; const a = new Uint8Array(b); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  async function yaziGom() { if (!yazilar) { const al = async (ad, d) => `@font-face{font-family:"${ad}";src:url(data:font/woff;base64,${b64(await (await fetch('font/' + d)).arrayBuffer())}) format("woff")}`; yazilar = (await Promise.all([al('Rebabi Nota', 'nota.woff'), al('Rebabi Metin', 'metin.woff'), al('Rebabi Baslik', 'baslik.woff')])).join(''); } return yazilar; }
  const resim = src => new Promise((ok, red) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => red(new Error('resim')); i.src = src; });
  /** Sayfaları tuvale çizer. sayfa: { en, boy }, govde: porte SVG'si (iç), kunye: {ad, sol:[], sag:[]} */
  const kitaBoy = q => q && q.length ? 40 + q.reduce((s, x) => s + x.length * 32 + 22, 0) : 0;
  async function sayfala(cizim, kunye, en, boy, kenar, sp) {
    const stil = await yaziGom(), us = 150, sonuc = []; let i = 0, no = 0; const S = cizim.sistem, ic = cizim.svg.match(/^<svg[^>]*>([\s\S]*)<\/svg>$/)[1].split(/(?=<g class="sis")/);
    while (i < S.length) {
      const bas = no ? kenar : kenar + us, ks = []; let y = bas; const y0 = S[i].y; while (i < S.length && (S[i].y - y0 + S[i].h + bas <= boy - kenar || !ks.length)) { ks.push(i); i++; } y = bas - y0;
      const bs = no ? '' : `<text x="${en / 2}" y="${kenar + 34}" text-anchor="middle" style="font:44px 'Rebabi Baslik'">${kacis(kunye.ad)}</text>` + kunye.sol.map((t, k) => `<text x="${kenar}" y="${kenar + 84 + k * 28}" style="font:22px 'Rebabi Metin'">${kacis(t)}</text>`).join('') + kunye.sag.map((t, k) => `<text x="${en - kenar}" y="${kenar + 84 + k * 28}" text-anchor="end" style="font:22px 'Rebabi Metin'">${kacis(t)}</text>`).join('');
      let kt = ''; if (i >= S.length && kunye.kita && kunye.kita.length) { let ky = y + S[S.length - 1].y + S[S.length - 1].h + 50; for (const q of kunye.kita) { for (const m of q) { if (ky < boy - 20) kt += `<text x="${kenar}" y="${ky}" style="font:25px 'Rebabi Metin'">${kacis(m)}</text>`; ky += 32; } ky += 22; } }
      const h = boy === Infinity ? S[S.length - 1].y + S[S.length - 1].h + bas + kenar : boy;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${en}" height="${Math.ceil(h)}"><style>${stil}${g.Porte.bicem('#1c120c', sp)}.bas text{font-family:inherit}</style><rect width="100%" height="100%" fill="#fff"/><g fill="#1c120c">${bs}${kt}</g><g class="porte" transform="translate(${kenar} ${y})" style="font-size:${sp * 4}px">${ks.map(k => ic[k]).join('')}</g></svg>`;
      const im = await resim('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), c = document.createElement('canvas'); c.width = en; c.height = Math.ceil(h); const x = c.getContext('2d'); x.drawImage(im, 0, 0); await new Promise(r => setTimeout(r, 60)); x.drawImage(im, 0, 0); sonuc.push(c); no++;
    }
    return sonuc;
  }
  const blobYap = (c, t, q) => new Promise(ok => c.toBlob(ok, t, q));
  async function pdf(tuvaller) {   // her sayfa bir JPEG
    const enc = new TextEncoder(), p = [], yer = []; let n = 0; const yaz = d => { const a = typeof d === 'string' ? enc.encode(d) : new Uint8Array(d); p.push(a); n += a.length; }, nes = s => { yer.push(n); yaz(`${yer.length} 0 obj\n${s}`); };
    yaz('%PDF-1.4\n'); const N = tuvaller.length; nes('<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); nes(`<</Type/Pages/Count ${N}/Kids[${tuvaller.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
    for (let i = 0; i < N; i++) { const c = tuvaller[i], j = await (await blobYap(c, 'image/jpeg', .9)).arrayBuffer(), W = 595.28, H = 841.89, k = 3 + i * 3, ic = `q ${W} 0 0 ${H} 0 0 cm /R Do Q`; nes(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</R ${k + 2} 0 R>>>>/Contents ${k + 1} 0 R>>\nendobj\n`); nes(`<</Length ${ic.length}>>stream\n${ic}\nendstream\nendobj\n`); nes(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.byteLength}>>stream\n`); yaz(j); yaz('\nendstream\nendobj\n'); }
    const x = n; yaz(`xref\n0 ${yer.length + 1}\n0000000000 65535 f \n${yer.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${yer.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(p, { type: 'application/pdf' });
  }
  const ARZXML = { '-8': 'double-slash-flat', '-5': 'flat', '-4': 'slash-flat', '-1': 'quarter-flat', 0: 'natural', 1: 'quarter-sharp', 4: 'sharp', 5: 'slash-quarter-sharp', 8: 'slash-sharp' }, TUR = { 192: 'whole', 96: 'half', 48: 'quarter', 24: 'eighth', 12: '16th', 6: '32nd', 3: '64th' };
  /** notalar: porte girdisiyle aynı. */
  function musicxml(a, bilgi) {
    const P = g.Porte, Q = P.Q, tu = Q / a.ceyrek, u = a.usul && a.usul.n ? a.usul : { n: 4, p: 4, bol: [1, 1, 1, 1] }, olcu = u.n * Q * 4 / u.p, no = a.notalar.filter(n => !n.carpma && !n.gizli); let bas = (a.baslar && a.baslar[0] || 0) * tu; const ilk = no[0].b * tu; while (bas > ilk + .5) bas -= olcu; while (bas + olcu <= ilk + .5) bas += olcu;
    const ol = [], koy = (s, d, n) => { let on = null; while (d > .5) { const k = Math.floor((s - bas + .25) / olcu), b = bas + k * olcu, e = Math.min(d, b + olcu - s); while (ol.length <= k) ol.push([]); const kn = []; let x = b; for (let q = 0; x < b + olcu - .5; q++) { kn.push(x); x += u.bol[q % u.bol.length] * Q * 4 / u.p; } kn.push(b + olcu); for (const [ps, v] of P.parcala(s, e, kn)) { const y = { v, n, on }; if (on) on.bag = true; on = n ? y : null; ol[k].push(y); } s += e; d -= e; } };
    let t = Math.min(ilk, Math.max(bas, ilk)); if (ilk > bas + 1) koy(bas, ilk - bas, null); for (const n of no) { const s = n.b * tu; if (s > t + 2) koy(t, s - t, null); koy(Math.max(s, t), Math.max(3, n.u * tu), n); t = Math.max(s, t) + Math.max(3, n.u * tu); }
    const alt = n => { const s = n.ariza * 12 / 53; return s ? `<alter>${s.toFixed(3)}</alter>` : ''; };
    const olc = ol.map((m, i) => { const dur = {}; return `<measure number="${i + 1}">` + (i ? '' : `<attributes><divisions>${Q}</divisions><key>${a.don.map(d => `<key-step>${d.h}</key-step><key-alter>${(d.ariza * 12 / 53).toFixed(3)}</key-alter><key-accidental>${ARZXML[d.ariza]}</key-accidental>`).join('') || '<fifths>0</fifths>'}</key><time><beats>${u.n}</beats><beat-type>${u.p}</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><direction placement="above"><direction-type><words>${kacis(bilgi.ust)}</words></direction-type><sound tempo="${Math.round(bilgi.tempo)}"/></direction>`) + m.map(y => { const tb = P.taban(y.v), nk = P.noktali(y.v) ? '<dot/>' : ''; if (!y.n) return `<note><rest/><duration>${Math.round(y.v)}</duration><type>${TUR[tb]}</type>${nk}</note>`; const n = y.n, k = n.h + n.oktav, d = a.don.find(q => q.h === n.h), o = dur[k] === undefined ? (d ? d.ariza : 0) : dur[k]; let ar = ''; if (!y.on && o !== n.ariza) { dur[k] = n.ariza; ar = `<accidental>${ARZXML[n.ariza]}</accidental>`; } return `<note><pitch><step>${n.h}</step>${alt(n)}<octave>${n.oktav}</octave></pitch><duration>${Math.round(y.v)}</duration>${y.on ? '<tie type="stop"/>' : ''}${y.bag ? '<tie type="start"/>' : ''}<type>${TUR[tb]}</type>${nk}${ar}${y.on || y.bag ? `<notations>${y.on ? '<tied type="stop"/>' : ''}${y.bag ? '<tied type="start"/>' : ''}</notations>` : ''}${n.hece && !y.on ? `<lyric><syllabic>${/-$/.test(n.hece) ? 'begin' : 'single'}</syllabic><text>${kacis(n.hece.replace(/-$/, ''))}</text></lyric>` : ''}</note>`; }).join('') + '</measure>'; }).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="3.1"><work><work-title>${kacis(bilgi.ad)}</work-title></work><identification><encoding><software>Rebabî</software></encoding></identification><part-list><score-part id="P1"><part-name>Rebap</part-name></score-part></part-list><part id="P1">\n${olc}\n</part></score-partwise>`;
  }
  const dosyaAdi = (s, uz) => (s.normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'eser') + uz;
  /** Android köprüsü varsa parça parça gönderir; yoksa paylaşır ya da indirir. */
  async function ver(blob, ad, kaydet) {
    if (g.Android && g.Android.dosyaBasla) { g.Android.dosyaBasla(ad, blob.type || 'application/octet-stream'); const P = 786432; for (let i = 0; i < blob.size; i += P) g.Android.dosyaEkle(b64(await blob.slice(i, i + P).arrayBuffer())); g.Android.dosyaBitir(!!kaydet); return 'paylas'; }
    const f = typeof File === 'function' ? new File([blob], ad, { type: blob.type }) : null; if (!kaydet && f && /iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'paylas'; } catch (e) { if (e.name === 'AbortError') return 'iptal'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'indir';
  }
  g.Disa = { kitaBoy, sayfala, pdf, blobYap, musicxml, dosyaAdi, ver, kacis };
})(self);
