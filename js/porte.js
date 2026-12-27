/* Porte çizimi (SVG). Ölçü, bağ, kiriş, sus ve Arel-Ezgi-Uzdilek değiştirme işaretleri. */
(function (kok) {
  'use strict';
  const Q = 48, ADIM = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const G = { sol: '\uE050', dolu: '\uE0A4', yarim: '\uE0A3', tam: '\uE0A2', nokta: '\uE1E7', sus: { 192: '\uE4E3', 96: '\uE4E4', 48: '\uE4E5', 24: '\uE4E6', 12: '\uE4E7', 6: '\uE4E8', 3: '\uE4E9' }, bayrakU: { 24: '\uE240', 12: '\uE242', 6: '\uE244', 3: '\uE246' }, bayrakA: { 24: '\uE241', 12: '\uE243', 6: '\uE245', 3: '\uE247' } };
  const ARZ = { '-8': '\uE440', '-5': '\uE441', '-4': '\uE442', '-1': '\uE443', 0: '\uE261', 1: '\uE444', 4: '\uE445', 5: '\uE446', 8: '\uE447' };
  const ARZEN = { '-8': 1.15, '-5': .92, '-4': 1.15, '-1': .92, 0: .68, 1: .92, 4: 1, 5: 1.36, 8: 1.37 };
  const DEGER = [192, 144, 96, 72, 48, 36, 24, 18, 12, 9, 6, 3];
  const yer = (h, o) => o * 7 + ADIM[h] - 34;            // orta çizgi (si) = 0
  const taban = v => [192, 96, 48, 24, 12, 6, 3].find(t => v >= t) || 3, noktali = v => v === taban(v) * 1.5;

  /** Süreyi yazılabilir nota değerlerine ayırır; vuruş kümelerinin sınırlarını gözetir. */
  function parcala(s, d, sinir) {
    const out = []; let g = 0;
    while (d > .5 && g++ < 24) {
      let son = Infinity; for (const x of sinir) if (x > s + .5) { son = x; break; } const kalan = son - s, bas = sinir.some(x => Math.abs(x - s) < .5);
      const v = DEGER.find(x => x <= d + .5 && (bas || x <= kalan + .5 || (x === 48 && s % 24 < .5 && d >= 48 && kalan >= 24))) || Math.min(3, d);
      out.push([s, v]); s += v; d -= v;
    }
    return out;
  }

  /** a: { notalar:[{b,u,h,oktav,ariza,sira,carpma,alt,ust}], ceyrek, usul:{n,p,bol}, baslar:[birim], don:[{h,oktav,ariza}], en, sp, adYok } */
  function ciz(a) {
    const sp = a.sp || 7, tu = Q / a.ceyrek, serbest = !a.usul || !a.usul.n, no = a.notalar.filter(n => !n.gizli);
    if (!no.length) return { svg: '', yuk: 0, konum: [], sistem: [] };
    const N = no.map(n => ({ s: n.b * tu, d: Math.max(3, n.u * tu), n })), ilk = N[0].s, son = N[N.length - 1].s + N[N.length - 1].d;
    // ---- ölçüler ----
    const bir = serbest ? 0 : Q * 4 / a.usul.p, olcu = serbest ? 0 : a.usul.n * bir, kume = serbest ? [] : a.usul.bol.map(x => x * bir), olculer = [];
    if (serbest && a.tekSatir) olculer.push({ s: ilk, e: son, bas: ilk, cizgi: 0, sade: true });
    else if (serbest) { for (let i = 0; i < N.length;) { let j = i, t = 0; while (j < N.length && t < Q * 6) { t = N[j].s + N[j].d - N[i].s; j++; if (j < N.length && N[j].s - (N[j - 1].s + N[j - 1].d) >= Q * .5) break; } const e = j < N.length ? N[j].s : N[j - 1].s + N[j - 1].d; olculer.push({ s: N[i].s, e, bas: N[i].s, cizgi: 0 }); i = j; } }
    else {
      const m = (a.baslar && a.baslar.length ? a.baslar : [0]).map(x => x * tu).sort((x, y) => x - y); let bas = m[0]; while (bas > ilk + .5) bas -= olcu; while (bas + olcu <= ilk + .5) bas += olcu;
      const isaret = m.slice(1).filter(x => x > ilk), altBol = olcu > Q * 6 ? Q * 4 : 0; let g = 0;
      while (bas < son - .5 && g++ < 4000) { let e = bas + olcu; const k = isaret.find(x => x > bas + .5 && x < e - .5); if (k) e = k; const t0 = Math.max(bas, ilk);
        if (altBol) { for (let p = bas; p < e - .5;) { let z = p + altBol; if (e - z < Q * 2) z = e; z = Math.min(z, e); if (z > t0 + .5 && p < son - .5) olculer.push({ s: Math.max(p, t0), e: z, bas, cizgi: z >= e - .5 ? 1 : 2, no: p === bas }); p = z; } }
        else olculer.push({ s: t0, e, bas, cizgi: 1, no: true }); bas = e; }
    }
    // ---- olaylar ----
    let ix = 0; const kalanNota = []; let sonAriza = null;
    for (const o of olculer) {
      const kn = []; if (serbest) { for (let x = o.s; x <= o.e + Q; x += Q) kn.push(x); } else { let x = o.bas; for (let q = 0; x < o.e - .5 && q < 400; q++) { kn.push(x); x += kume[q % kume.length] * (kume[q % kume.length] < Q && bir < Q && kume.length === 1 ? 2 : 1); } kn.push(o.e); }
      o.kn = kn; o.olay = []; let t = o.s;
      const ekleSus = (p, q) => { if (q - p < (serbest ? Q * .45 : 2.9)) return; for (const [s, v] of parcala(p, q - p, kn)) o.olay.push({ sus: true, s, v }); };
      while (kalanNota.length) { const k = kalanNota.shift(), e = Math.min(o.e, k.s + k.d); for (const [s, v] of parcala(o.s, e - o.s, kn)) { const y = { s, v, n: k.n, bagli: k.onceki }; k.onceki.bagla = y; k.onceki = y; o.olay.push(y); } t = e; if (k.s + k.d > o.e + .5) { kalanNota.unshift(k); break; } }
      while (ix < N.length && N[ix].s < o.e - .5) {
        const x = N[ix]; if (x.n.carpma) { (o.bekle = o.bekle || []).push(x.n); ix++; continue; } if (x.s > t + 1) ekleSus(t, x.s); const e = Math.min(o.e, x.s + x.d); let on = null;
        for (const [s, v] of parcala(x.s, Math.max(3, e - x.s), kn)) { const y = { s, v, n: x.n, bagli: on }; if (on) on.bagla = y; else if (o.bekle) { y.carp = o.bekle; o.bekle = null; } on = y; o.olay.push(y); }
        if (x.s + x.d > o.e + .5) kalanNota.push({ s: x.s, d: x.d, n: x.n, onceki: on }); t = e; ix++;
      }
      if (!serbest && t < Math.min(o.e, son) - 1 && !kalanNota.length) ekleSus(t, o.e); else if (!serbest && !o.olay.length) ekleSus(o.s, o.e);
      // değiştirme işaretleri: donanım + ölçü içinde kalıcılık
      const dur = {}; const don = h => { const d = a.don.find(x => x.h === h); return d ? d.ariza : 0; };
      const isle = n => { const k = n.h + n.oktav, c = dur[k] === undefined ? don(n.h) : dur[k]; if (c !== n.ariza) { dur[k] = n.ariza; return true; } return false; };
      for (const y of o.olay) { if (y.sus) continue; if (y.carp) y.carpA = y.carp.map(isle); if (!y.bagli) y.ar = isle(y.n); }
      // genişlikler
      for (const y of o.olay) { y.w = (1.15 + 1.12 * Math.log2(y.v / 12 + 1)) + (noktali(y.v) ? .35 : 0); y.on = (y.ar ? ARZEN[y.n.ariza] + .25 : 0); if (y.carp) y.on += y.carp.reduce((s, c, i) => s + 1.05 + (y.carpA[i] ? ARZEN[c.ariza] * .65 + .1 : 0), .15); if (y.n && y.n.alt && !y.bagli) y.w = Math.max(y.w, .55 + y.n.alt.length * .62); y.w = a.tekSatir ? 3.7 : Math.max(y.w, 1.75); }
      o.sb = o.cizgi ? .55 : .3; o.w = o.olay.reduce((s, y) => s + y.w + y.on, 0) + o.sb;
    }
    // ---- satırlara dağıtım ----
    const en = a.en / sp, bosluk = 0, donEn = a.don.reduce((s, d) => s + ARZEN[d.ariza] + .12, 0), basEn = ilkS => 3.3 + donEn + (donEn ? .5 : .2) + (ilkS && !serbest ? 2.6 : 0), satir = []; let st = null;
    const yeni = () => { st = { o: [], w: 0, bas: basEn(!satir.length) }; satir.push(st); };
    const sigar = w => st.w + w <= en - st.bas - bosluk; yeni();
    for (const o of olculer) {
      if (!o.olay.length) continue; if (!sigar(o.w) && st.o.length) yeni();
      if (sigar(o.w)) { st.o.push(o); st.w += o.w; continue; }
      // ölçü satıra sığmıyor: vuruş başlarından böl
      let p = { ...o, olay: [], w: .3, sb: .3, cizgi: 0 }; const it = o.olay.slice();
      while (it.length) { let k = 1; while (k < it.length && !o.kn.some(x => Math.abs(x - it[k].s) < .5)) k++; const g = it.splice(0, k), w = g.reduce((s, y) => s + y.w + y.on, 0); if (!sigar(p.w + w) && p.olay.length) { st.o.push(p); st.w += p.w; yeni(); p = { ...o, olay: [], w: .3, sb: .3, cizgi: 0, no: false }; } p.olay.push(...g); p.w += w; }
      p.cizgi = o.cizgi; p.w += o.sb - .3; p.sb = o.sb; st.o.push(p); st.w += p.w;
    }
    // ---- çizim ----
    const R = v => Math.round(v * 100) / 100, X = v => R(v * sp), par = [], konum = [], sistem = []; let Y = 0;
    const gl = (x, y, c, o2) => `<text x="${X(x)}" y="${X(y)}"${o2 || ''}>${c}</text>`, ince = .13, sap = .12;
    const kirisle = (o, hedef) => {
        const kumeler = []; let k = null, kb = -1; for (const y of o.olay) { const b = o.kn.filter(q => q <= y.s + .5).length; if (!y.sus && taban(y.v) < Q) { if (k && b === kb) k.push(y); else { k = [y]; kumeler.push(k); kb = b; } } else k = null; }
        for (const m of kumeler) if (m.length > 1) {
          const p = m.map(y => -yer(y.n.h, y.n.oktav) / 2), yu = p.reduce((q, r) => q + r, 0) / p.length > 0 ? true : false, sx = m.map(y => y.x + (yu ? 1.18 - sap / 2 : sap / 2)), yn = yu ? -1 : 1;
          const cok = Math.max(...m.map(y => [24, 12, 6, 3].indexOf(taban(y.v)))), boy = 3 + cok * .55; let y0 = p[0] + yn * boy, y1 = p[p.length - 1] + yn * boy, eg = Math.max(-1, Math.min(1, (y1 - y0) * .5)) / (sx[sx.length - 1] - sx[0] || 1);
          eg = Math.max(-.16, Math.min(.16, eg)); let c = yu ? Infinity : -Infinity; m.forEach((y, i) => { const v = p[i] + yn * boy - eg * (sx[i] - sx[0]); c = yu ? Math.min(c, v) : Math.max(c, v); }); const hy = q => c + eg * (q - sx[0]);
          m.forEach((y, i) => { y.sapY = hy(sx[i]); y.sapX = sx[i]; y.yu = yu; y.kiris = true; });
          for (let d = 0; d <= cok; d++) { const of = -yn * d * .78, kt = -yn * .5; let i = 0; const sev = y => [24, 12, 6, 3].indexOf(taban(y.v)); while (i < m.length) { if (sev(m[i]) < d) { i++; continue; } let j = i; while (j + 1 < m.length && sev(m[j + 1]) >= d) j++; let xa = sx[i] - sap / 2, xb = sx[j] + sap / 2; if (i === j) { if (i === 0) xb = xa + 1.1; else xa = xb - 1.1; } hedef.push(`<path class="k" d="M${X(xa)} ${X(hy(xa) + of)}L${X(xb)} ${X(hy(xb) + of)}V${X(hy(xb) + of + kt)}L${X(xa)} ${X(hy(xa) + of + kt)}Z"/>`); i = j + 1; } }
        }
    };
    satir.forEach((s, si) => {
      const sbt = s.o.reduce((q, o) => q + o.sb, 0), icW = s.w - sbt, ek = Math.max(0, en - s.bas - s.w), sonSatir = si === satir.length - 1, uz = a.tekSatir ? ek : sonSatir ? Math.min(ek, icW * .18) : ek > icW * 1.3 ? icW * .9 : ek, kat = 1 + uz / icW, bitis = uz < ek - .01 ? s.bas + icW * kat + sbt : en;
      // yatay yerler ve kirişler, sonra dikey sınırlar
      let x = s.bas; const kirisler = [];
      for (const o of s.o) { o.x0 = x; for (const y of o.olay) { y.x = x + y.on * kat ** .3; x += (y.w + y.on) * kat; } o.x1 = x; x += o.sb; kirisle(o, kirisler); }
      let ust = -2, altY = 2; for (const o of s.o) for (const y of o.olay) if (y.n) { const p = -yer(y.n.h, y.n.oktav) / 2, u = y.kiris ? y.sapY : taban(y.v) >= 192 ? p : p + (p > 0 ? -3.5 : 3.5); ust = Math.min(ust, p - .7, u - .1); altY = Math.max(altY, p + .7, u + .1); }
      ust = Math.min(ust, -3); altY = Math.max(altY, 2.6); const etiket = s.o.some(o => o.olay.some(y => y.n && y.n.alt)), oy = Y - ust + (si ? .5 : .3), alt = altY + (etiket ? 1.9 : .5), g = [], ge = [];
      for (let k = -2; k <= 2; k++) g.push(`<path class="c" d="M0 ${X(k)}H${X(bitis)}"/>`);
      g.push(gl(.25, 1, G.sol)); g.push(...kirisler); x = 3.2; for (const d of a.don) { g.push(gl(x, -yer(d.h, d.oktav) / 2, ARZ[d.ariza])); x += ARZEN[d.ariza] + .12; }
      if (!si && !serbest) { x += donEn ? .35 : .1; const r = n => String(n).split('').map(c => String.fromCharCode(0xE080 + +c)).join(''), w = t => t.length * 1.72, a1 = r(a.usul.n), a2 = r(a.usul.p), mw = Math.max(w(a1), w(a2)); g.push(gl(x + (mw - w(a1)) / 2, -1, a1), gl(x + (mw - w(a2)) / 2, 1, a2)); }
      s.o.forEach((o, oi) => {
        if (o.no && oi === 0 && si && !a.adYok) { const nn = 1 + olculer.filter(q => q.no && q.s < o.s - .5).length; g.push(`<text class="on" x="${X(.1)}" y="${X(-2.9)}">${nn}</text>`); }
        x = o.x1;
        for (const y of o.olay) {
          if (y.sus) { const t = taban(y.v), sy = t === 192 ? -1 : 0; g.push(gl(y.x + (t >= 96 ? .2 : 0), sy, G.sus[t])); if (noktali(y.v)) g.push(gl(y.x + 1.5, -.5, G.nokta)); continue; }
          const n = y.n, ps = yer(n.h, n.oktav), py = -ps / 2, t = taban(y.v), z = [], hw = t >= 192 ? 1.69 : 1.18;
          for (let l = 6; l <= Math.abs(ps); l += 2) z.push(`<path class="e" d="M${X(y.x - .35)} ${X(ps > 0 ? -l / 2 : l / 2)}h${X(hw + .7)}"/>`);
          if (y.ar) z.push(gl(y.x - ARZEN[n.ariza] - .2, py, ARZ[n.ariza]));
          z.push(gl(y.x, py, t >= 192 ? G.tam : t >= 96 ? G.yarim : G.dolu)); if (noktali(y.v)) z.push(gl(y.x + hw + .3, ps % 2 ? py : py - .5, G.nokta));
          if (t < 192) { let yu = y.yu, tx = y.sapX, ty = y.sapY; if (!y.kiris) { yu = ps < 0; tx = y.x + (yu ? 1.18 - sap / 2 : sap / 2); ty = py + (yu ? -3.5 : 3.5); if (ps <= -8) ty = Math.min(ty, 0); if (ps >= 8) ty = Math.max(ty, 0); if (t < 48) z.push(gl(tx - sap / 2, ty, (yu ? G.bayrakU : G.bayrakA)[t])); } y.yu = yu; z.push(`<path class="s" d="M${X(tx)} ${X(py + (yu ? -.17 : .17))}V${X(ty)}"/>`); }
          if (y.carp) { let cx = y.x - (y.ar ? ARZEN[n.ariza] + .25 : 0) - .15; for (let i = y.carp.length - 1; i >= 0; i--) { const c = y.carp[i], cy = -yer(c.h, c.oktav) / 2, f = .62; cx -= 1.05; const q = X(4 * f); z.push(`<g class="crp" data-i="${c.sira}">` + gl(cx, cy, G.dolu, ` style="font-size:${q}px"`) + `<path class="s" d="M${X(cx + .7)} ${X(cy - .1)}V${X(cy - 2.3)}"/>` + gl(cx + .67, cy - 2.3, G.bayrakU[24], ` style="font-size:${q}px"`) + `<path class="s" d="M${X(cx + .3)} ${X(cy - 1)}L${X(cx + 1.4)} ${X(cy - 1.9)}"/>` + (y.carpA[i] ? gl(cx - ARZEN[c.ariza] * .65 - .1, cy, ARZ[c.ariza], ` style="font-size:${q}px"`) : '') + '</g>'); if (y.carpA[i]) cx -= ARZEN[c.ariza] * .65 + .1; konum[c.sira] = { x: X(cx), g: X(1.2), y: X(oy), s: si }; } }
          if (y.bagla) { const b = y.bagla; y.baglaCiz = true; }
          if (y.bagli) { const q = y.bagli, ayni = q.satir === si, up = !(y.yu), x1 = ayni ? q.x + 1.35 : s.bas - .9, x2 = y.x - .15, by = py + (up ? -.6 : .6), dy = up ? -.9 : .9; z.push(`<path class="b" d="M${X(x1)} ${X(by)}Q${X((x1 + x2) / 2)} ${X(by + dy)} ${X(x2)} ${X(by)}Q${X((x1 + x2) / 2)} ${X(by + dy * .72)} ${X(x1)} ${X(by)}Z"/>`); }
          if (!y.bagli && n.alt) z.push(`<text class="et" x="${X(y.x + hw / 2)}" y="${X(altY + 1.35)}">${n.alt}</text>`);
          y.satir = si; const w = (y.w * kat) || 2; if (!y.bagli) konum[n.sira] = { x: X(y.x), g: X(w), y: X(oy), s: si }; else if (konum[n.sira] && konum[n.sira].s === si) konum[n.sira].g = X(y.x + w) - konum[n.sira].x;
          g.push(`<g class="n${n.sinif ? ' ' + n.sinif : ''}" data-i="${n.sira}"><rect class="v" x="${X(y.x - .5 - (y.on || 0) * .5)}" y="${X(ust)}" width="${X(w)}" height="${X(altY - ust + 1.2)}"/>${z.join('')}</g>`);
        }
        if (o.cizgi === 1) { const sonuncu = sonSatir && oi === s.o.length - 1; if (sonuncu) g.push(`<path class="s" d="M${X(x + .02)} ${X(-2)}V${X(2)}"/><path class="kal" d="M${X(x + .45)} ${X(-2)}V${X(2)}"/>`); else g.push(`<path class="s" d="M${X(oi === s.o.length - 1 ? bitis - .06 : x + .1)} ${X(-2)}V${X(2)}"/>`); }
        else if (o.cizgi === 2) g.push(`<path class="s kes" d="M${X(oi === s.o.length - 1 ? bitis - .06 : x + .1)} ${X(-2)}V${X(2)}"/>`);
        else if (serbest && !o.sade) g.push(`<path class="s" d="M${X(x)} ${X(-2.6)}V${X(-1.6)}"/>`);
      });
      par.push(`<g class="sis" data-s="${si}" transform="translate(0 ${X(oy)})">${g.join('')}</g>`); sistem.push({ y: X(Y), h: X(alt - ust + 1), orta: X(oy) }); Y = oy + alt + .9;
    });
    const H = X(Y), W = R(a.en); return { svg: `<svg xmlns="http://www.w3.org/2000/svg" class="porte" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="font-size:${R(sp * 4)}px;--sp:${sp}px">${par.join('')}</svg>`, yuk: H, konum, sistem };
  }
  /** Dışa aktarmada SVG'nin içine gömülen biçem. */
  const bicem = (murekkep, sp) => `.porte text{font-family:"Rebabi Nota";fill:${murekkep}}.porte .et,.porte .on{font-family:"Rebabi Metin",sans-serif;font-size:${(sp * 1.55).toFixed(1)}px;text-anchor:middle}.porte .on{font-size:${(sp * 1.3).toFixed(1)}px;text-anchor:start}.porte path{fill:none;stroke:${murekkep}}.porte .c{stroke-width:${(sp * .11).toFixed(2)};opacity:.75}.porte .e{stroke-width:${(sp * .15).toFixed(2)}}.porte .s{stroke-width:${(sp * .13).toFixed(2)}}.porte .kes{stroke-dasharray:${(sp * .5).toFixed(1)} ${(sp * .4).toFixed(1)}}.porte .kal{stroke-width:${(sp * .45).toFixed(2)}}.porte .k,.porte .b{fill:${murekkep};stroke:none}.porte .v{fill:transparent}`;
  const Porte = { ciz, bicem, yer, ARZ, ARZEN, Q, parcala, taban, noktali };
  if (typeof module !== 'undefined' && module.exports) module.exports = Porte; kok.Porte = Porte;
})(typeof globalThis !== 'undefined' ? globalThis : self);
