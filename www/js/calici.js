/* Kayıt ile rebabı birlikte çalan oynatıcı. */
(function (g) {
  'use strict';
  class Calici {
    constructor(olay) {
      this.olay = olay || (() => { }); this.k = new Audio(); this.r = new Audio(); this.kar = 0; this.hizi = 1; this.don = null; this.oynuyor = false; this.konum = 0; this.kayma = 0;
      for (const a of [this.k, this.r]) { a.preload = 'auto'; a.preservesPitch = a.webkitPreservesPitch = a.mozPreservesPitch = true; }
      this.k.volume = .5; this.sesAyari = this.k.volume === .5;     // iPhone'da volume değişmez, kazanç düğümü gerekir
    }
    dugum() { if (this.sesAyari || this.gk) return; const C = window.AudioContext || window.webkitAudioContext; this.c = new C(); const b = a => { const s = this.c.createMediaElementSource(a), n = this.c.createGain(); s.connect(n); n.connect(this.c.destination); return n; }; this.gk = b(this.k); this.gr = b(this.r); }
    yukle(kayit, rebap, kayma) { this.dur(); this.kayma = kayma || 0; if (this.uk !== kayit) { this.uk = kayit; if (kayit) this.k.src = kayit; else this.k.removeAttribute('src'); } this.rebapVer(rebap); this.konum = 0; }
    rebapVer(u) { if (this.ur === u) return; this.ur = u; if (u) this.r.src = u; else this.r.removeAttribute('src'); }
    get cal() { return { k: !!this.uk && this.kar < .97, r: !!this.ur && this.kar > .03 }; }
    ses() { const m = this.uk ? this.kar : 1, a = Math.cos(m * Math.PI / 2), b = Math.sin(m * Math.PI / 2); if (this.gk) { this.gk.gain.value = a; this.gr.gain.value = b; } else { this.k.volume = Math.max(0, Math.min(1, a)); this.r.volume = Math.max(0, Math.min(1, b)); } }
    zaman() { if (!this.oynuyor) return this.konum; const c = this.cal; return c.k ? this.k.currentTime - this.kayma : c.r ? this.r.currentTime : this.konum; }
    async oynat() {
      this.dugum(); if (this.c && this.c.state === 'suspended') this.c.resume(); this.ses(); const c = this.cal, t = this.konum; if (!c.k && !c.r) return;
      if (this.don && (t < this.don[0] - .05 || t >= this.don[1] - .05)) this.konum = this.don[0];
      const is = []; for (const [a, v, o] of [[this.k, c.k, this.kayma], [this.r, c.r, 0]]) { if (!v) { a.pause(); continue; } a.currentTime = this.konum + o; a.playbackRate = this.hizi; is.push(a.play()); }
      this.oynuyor = true; try { await Promise.all(is); } catch (e) { if (e.name !== 'AbortError') { this.oynuyor = false; this.olay('hata', e); return; } } this.olay('durum'); cancelAnimationFrame(this.z); this.dongu();
    }
    dongu() {
      if (!this.oynuyor) return; const c = this.cal, t = this.zaman(), ana = c.k ? this.k : this.r;
      if (this.don && t >= this.don[1]) { this.git(this.don[0]); }
      else if (c.k && c.r && !this.k.seeking && !this.r.seeking) { const f = this.r.currentTime - (this.k.currentTime - this.kayma); if (Math.abs(f) > .06 && Date.now() - (this.sonDz || 0) > 900) { this.sonDz = Date.now(); this.r.currentTime = this.k.currentTime - this.kayma + .02; } }
      if (ana.ended || (this.son && t > this.son)) { this.dur(); this.konum = 0; this.olay('durum'); this.olay('zaman', 0); return; }
      this.olay('zaman', t); this.z = requestAnimationFrame(() => this.dongu());
    }
    dur() { if (this.oynuyor) this.konum = Math.max(0, this.zaman()); this.oynuyor = false; this.k.pause(); this.r.pause(); cancelAnimationFrame(this.z); this.olay('durum'); }
    git(t) { t = Math.max(0, t); this.konum = t; if (this.oynuyor) { const c = this.cal; if (c.k) this.k.currentTime = t + this.kayma; if (c.r) this.r.currentTime = t; } this.olay('zaman', t); }
    hiz(v) { this.hizi = v; this.k.playbackRate = this.r.playbackRate = v; }
    async karisim(m) { const o = this.cal, t = this.zaman(); this.kar = m; this.ses(); const y = this.cal; if (this.oynuyor && (o.k !== y.k || o.r !== y.r)) { this.konum = t; await this.oynat(); } }
  }
  /** Kısa sesler (perde, dizi, akort) için. */
  let ctx = null, sonKaynak = null; const kisa = { async cal(L, R, sr, dongu) { kisa.sus(); const C = window.AudioContext || window.webkitAudioContext; ctx = ctx || new C(); if (ctx.state === 'suspended') await ctx.resume(); const b = ctx.createBuffer(2, L.length, sr); b.getChannelData(0).set(L); b.getChannelData(1).set(R || L); const s = ctx.createBufferSource(); s.buffer = b; if (dongu) { s.loop = true; s.loopStart = dongu[0]; s.loopEnd = dongu[1]; } const k = ctx.createGain(); s.connect(k); k.connect(ctx.destination); s.start(); sonKaynak = { s, k, t0: ctx.currentTime }; return sonKaynak; }, sus() { if (sonKaynak) { const { s, k } = sonKaynak; try { k.gain.setTargetAtTime(0, ctx.currentTime, .04); s.stop(ctx.currentTime + .25); } catch (e) { } sonKaynak = null; } }, zaman() { return sonKaynak ? ctx.currentTime - sonKaynak.t0 : 0; } };
  g.Calici = Calici; g.KisaSes = kisa;
})(self);
