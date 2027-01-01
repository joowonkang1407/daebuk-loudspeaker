// 스크래치 페이퍼 배경: 검은 크레용을 긁으면 밑에 칠한 무지개가 나옴
const RAIN = [['#c8103c', '#ff6a13', '#ffd21f', '#5fa52b', '#1577d6', '#7a3fd0'], ['#ff5d8f', '#ffb020', '#ffe830', '#37c8a0', '#39a0ff', '#b06bff'], ['#0b6e4f', '#37c871', '#d9f26b', '#5ad1e6', '#1577d6', '#1b2a8f']];
export class Scratch {
  constructor(cv, { theme = 0, text = '강오리 PC방', at = [.5, .4], size = .15, duck = true, live = true } = {}) { Object.assign(this, { cv, theme, text, at, size, duck, live }); this.x = cv.getContext('2d'); this.fit = () => this.draw(); addEventListener('resize', this.fit); this.draw(); if (live) this.hook(); }
  rnd() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
  layer(f) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; f(c.getContext('2d'), c); return c; }
  stroke(x, a, b, c, d, w) { const n = Math.max(3, Math.hypot(c - a, d - b) / 9 | 0); x.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, j = () => (this.rnd() - .5) * w * .7; x.lineTo(a + (c - a) * t + j(), b + (d - b) * t + j()); } x.lineWidth = w * (.6 + this.rnd() * .7); x.stroke(); }
  draw() {
    const d = Math.min(devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight; this.d = d; this.w = this.cv.width = W * d; this.h = this.cv.height = H * d; this.s = 77;
    const { w, h } = this, u = Math.min(w, h);
    this.rain = this.layer(x => {
      const cols = RAIN[this.theme], g = x.createLinearGradient(0, h * .15, w, h * .85); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.lineCap = 'round'; for (let i = 0; i < 900; i++) { x.strokeStyle = this.rnd() > .5 ? '#ffffff22' : '#00000018'; const a = this.rnd() * w, b = this.rnd() * h, l = 40 + this.rnd() * 90; this.stroke(x, a, b, a + l, b - l * .5, 2 + this.rnd() * 3); }
    });
    this.wax = this.layer(x => {
      x.fillStyle = '#17141f'; x.fillRect(0, 0, w, h); x.lineCap = 'round';
      for (let i = 0; i < 1500; i++) { x.strokeStyle = this.rnd() > .5 ? '#221e2d66' : '#0f0d1566'; const a = this.rnd() * w, b = this.rnd() * h, l = 60 + this.rnd() * 160; this.stroke(x, a, b, a + l, b + l * .35, 2 + this.rnd() * 4); }
      x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; x.lineCap = 'round';
      // 글자를 빗금으로 긁기
      if (this.text) {
        const fs = Math.min(u * this.size * 1.9, w * .86 / (this.text.length * .78)), cx = w * this.at[0], cy = h * this.at[1];
        const ink = this.layer(y => { y.lineCap = 'round'; y.strokeStyle = '#000'; const tw = fs * this.text.length; for (let p = -fs; p < tw + fs; p += 3.4 * d) this.stroke(y, cx - tw / 2 + p, cy + fs * .8, cx - tw / 2 + p + fs * .75, cy - fs * .8, 2.1 * d); y.globalCompositeOperation = 'destination-in'; y.font = `900 ${fs}px "Noto Sans KR","Malgun Gothic",sans-serif`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(this.text, cx, cy); });
        x.drawImage(ink, 0, 0); x.font = `900 ${fs}px "Noto Sans KR","Malgun Gothic",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 2.2 * d; x.strokeText(this.text, cx, cy); x.lineWidth = 1.1 * d; x.strokeText(this.text, cx + 2 * d, cy - 1 * d);
      }
      // 물결과 별
      for (let k = 0; k < 7; k++) { const y0 = h * (.8 + k * .034), A = u * .012, L = u * .16; x.lineWidth = (1.2 + this.rnd() * 1.6) * d; x.beginPath(); for (let p = -20; p < w + 20; p += 8 * d) x.lineTo(p, y0 + Math.sin(p / L * 6.28 + k * 1.3) * A + (this.rnd() - .5) * 1.5 * d); x.stroke(); }
      for (let k = 0; k < 46; k++) { const a = this.rnd() * w, b = this.rnd() * h * .72, r = (3 + this.rnd() * 9) * d, n = this.rnd() > .6 ? 4 : 3; for (let i = 0; i < n; i++) { const t = i * Math.PI / n + .3; this.stroke(x, a - Math.cos(t) * r, b - Math.sin(t) * r, a + Math.cos(t) * r, b + Math.sin(t) * r, 1.4 * d); } }
      if (this.duck) this.drawDuck(x, w * .84, h * .8, u * .19);
    });
    this.paint();
  }
  drawDuck(x, cx, cy, r) { // 물에 뜬 오리, 빗금으로
    const d = this.d, body = new Path2D(); body.ellipse(cx, cy, r * 1.05, r * .5, 0, 0, 7); const head = new Path2D(); head.arc(cx - r * .55, cy - r * .72, r * .46, 0, 7); const bill = new Path2D(); bill.ellipse(cx - r * 1.08, cy - r * .62, r * .25, r * .11, -.1, 0, 7);
    x.save(); const ps = [[body, 5], [head, 4], [bill, 2.4]];
    for (const [p, g] of ps) { x.save(); x.clip(p); for (let q = -r * 1.6; q < r * 1.6; q += g * d) this.stroke(x, cx + q - r * .4, cy + r * .7, cx + q + r * .5, cy - r * 1.4, 1.9 * d); x.restore(); x.lineWidth = 2.6 * d; x.stroke(p); }
    x.beginPath(); x.moveTo(cx - r * .1, cy - r * .12); x.quadraticCurveTo(cx + r * .45, cy - r * .4, cx + r * .8, cy - r * .05); x.quadraticCurveTo(cx + r * .4, cy + r * .25, cx - r * .1, cy - r * .12); x.lineWidth = 3 * d; x.stroke(); x.restore();
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#17141f'; x.beginPath(); x.arc(cx - r * .68, cy - r * .82, r * .065, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out';
  }
  paint() { this.x.globalCompositeOperation = 'source-over'; this.x.drawImage(this.rain, 0, 0); this.x.drawImage(this.wax, 0, 0); }
  hook() {
    let p = null, n = 0; const wx = () => this.wax.getContext('2d');
    this.cv.addEventListener('pointermove', e => {
      if (this.need && !(e.buttons & 1)) { p = null; return; }
      const q = [e.clientX * this.d, e.clientY * this.d]; if (p && Math.hypot(q[0] - p[0], q[1] - p[1]) < 4) return;
      if (p) { const x = wx(); x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; x.lineCap = 'round'; this.s ||= 7; for (const o of [-5, 0, 4]) this.stroke(x, p[0] + o * this.d, p[1] + o * .6 * this.d, q[0] + o * this.d, q[1] + o * .6 * this.d, 2.6 * this.d); if (!n++) requestAnimationFrame(() => { n = 0; this.paint(); }); }
      p = q;
    });
    this.cv.addEventListener('pointerleave', () => { p = null; });
  }
}
