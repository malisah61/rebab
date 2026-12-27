/* Mikrofonla canlı perde takibi (akort ve birlikte çalma). */
(function (g) {
  'use strict';
  /** YIN: x (Float32), sr → { hz, guven }. */
  function yin(x, sr, alt, ust) {
    const W = Math.floor(x.length / 2), a = Math.max(2, Math.floor(sr / ust)), b = Math.min(W - 1, Math.ceil(sr / alt)), d = new Float32Array(b + 2); let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; e = Math.sqrt(e / x.length); if (e < .0018) return { hz: 0, guven: 0, ses: e };
    let top = 0, c = 1; const m = new Float32Array(b + 2).fill(1);
    for (let t = 1; t <= b + 1; t++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[i] - x[i + t]; s += q * q; } d[t] = s; top += s; m[t] = top ? s * t / top : 1; }
    let k = -1; for (let t = a; t <= b; t++) if (m[t] < .14) { while (t + 1 <= b && m[t + 1] < m[t]) t++; k = t; break; } if (k < 0) { for (let t = a; t <= b; t++) if (m[t] < c) { c = m[t]; k = t; } if (c > .35) return { hz: 0, guven: 1 - c, ses: e }; }
    const p = m[k - 1], q = m[k], r = m[k + 1], f = p - 2 * q + r, o = Math.abs(f) > 1e-9 ? .5 * (p - r) / f : 0; return { hz: sr / (k + Math.max(-1, Math.min(1, o))), guven: 1 - q, ses: e };
  }
  class Dinleyici {
    async ac(cb) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('mikrofon-yok');
      this.akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      const C = window.AudioContext || window.webkitAudioContext; this.c = new C(); if (this.c.state === 'suspended') await this.c.resume();
      const k = this.c.createMediaStreamSource(this.akis), al = this.c.createBiquadFilter(); al.type = 'lowpass'; al.frequency.value = 3500; this.an = this.c.createAnalyser(); this.an.fftSize = 8192; k.connect(al); al.connect(this.an);
      const n = Math.max(1, Math.round(this.c.sampleRate / 12000)), sr = this.c.sampleRate / n, buf = new Float32Array(this.an.fftSize), L = Math.floor(sr * .075), y = new Float32Array(L); this.calisiyor = true;
      const dn = () => { if (!this.calisiyor) return; this.an.getFloatTimeDomainData(buf); const p0 = buf.length - L * n; for (let i = 0; i < L; i++) { let s = 0; for (let j = 0; j < n; j++) s += buf[p0 + i * n + j]; y[i] = s / n; } cb(yin(y, sr, 80, 1100)); this.z = setTimeout(dn, 24); }; dn();
    }
    kapat() { this.calisiyor = false; clearTimeout(this.z); if (this.akis) this.akis.getTracks().forEach(t => t.stop()); if (this.c) this.c.close().catch(() => { }); this.akis = this.c = null; }
  }
  /** Mikrofondan kayıt (MediaRecorder). */
  class Kaydedici {
    async basla() {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('mikrofon-yok');
      this.akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const t = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)); this.p = [];
      this.r = new MediaRecorder(this.akis, t ? { mimeType: t, audioBitsPerSecond: 160000 } : undefined); this.r.ondataavailable = e => { if (e.data.size) this.p.push(e.data); }; this.r.start(1000); this.t0 = Date.now();
      const C = window.AudioContext || window.webkitAudioContext; this.c = new C(); this.an = this.c.createAnalyser(); this.an.fftSize = 1024; this.c.createMediaStreamSource(this.akis).connect(this.an); this.b = new Float32Array(1024);
    }
    seviye() { if (!this.an) return 0; this.an.getFloatTimeDomainData(this.b); let s = 0; for (const x of this.b) s += x * x; return Math.min(1, Math.sqrt(s / 1024) * 5); }
    bitir() { return new Promise(ok => { this.r.onstop = () => { this.birak(); ok(new Blob(this.p, { type: this.r.mimeType || 'audio/webm' })); }; this.r.stop(); }); }
    birak() { if (this.akis) this.akis.getTracks().forEach(t => t.stop()); if (this.c) this.c.close().catch(() => { }); this.akis = this.c = this.an = null; }
  }
  g.Canli = { yin, Dinleyici, Kaydedici };
})(self);
