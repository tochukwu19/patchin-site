// Two meshes, the same in every way. The grey one is the site: on top, and it never moves. The
// coloured one is your code, underneath. In line, each of your threads is hidden by one of theirs,
// except where you've changed something: there, yours lie half a step over, and show.
const { min, max, floor, ceil, round, sin, cos, hypot, abs, tanh, sign } = Math;
const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SPEED = 2.4, STOP = .5, JUMP = 2.5;     // bands of shimmer a second (under three: that's the limit for flashing); where it waits before the snap; how far a save throws it

const weaves = [
  (x, y) => { const a = abs((x % 16) - 8), b = abs((y % 16) - 8); return (a + b) % 6 < 3; },    // diamonds
  (x, y) => ((floor(x / 8) % 2 ? x : -x) + y + 800) % 4 < 2,                                   // herringbone
  (x, y) => ((x >> 2) + (y >> 2)) % 2 === 0,                                                   // blocks
  (x, y) => { const a = x % 12 - 5.5, b = y % 12 - 5.5; return a * a + b * b < 15; },            // spots
  (x, y) => (x + y) % 6 < 3,                                                                   // twill
  (x, y) => y % 6 < 3,                                                                         // stripes
];

// One step of the mesh, in whole device pixels, or the screen adds bands of its own.
const grid = {};
function setGrid() {
  const D = min(3, devicePixelRatio || 1), css = document.documentElement.clientWidth;
  Object.assign(grid, { D, g: round((css < 640 ? 4.5 : css < 1000 ? 5.5 : 6.5) * D), edge: round(parseFloat(getComputedStyle($('header')).paddingLeft) * D) });
  const probe = document.body.appendChild(document.createElement('i'));
  grid.ink = Object.fromEntries(['site', 'page', 'thread'].map((n) => { probe.style.color = `var(--${n})`; return [n, getComputedStyle(probe).color]; }));
  probe.remove();
}

class Mesh {
  constructor(el, plan, bands) {
    Object.assign(this, { el, plan, bands: still.matches ? 0 : bands, phase: 'true', since: 0, on: false });
    this.canvas = el.querySelector('canvas');
    this.pen = this.canvas.getContext('2d');
    let drag = null;
    el.addEventListener('pointerdown', (e) => { if (still.matches || e.button) return; drag = { x: e.clientX, bands: this.bands }; el.setPointerCapture(e.pointerId); this.go('held'); });
    el.addEventListener('pointermove', (e) => { if (drag) { this.bands = clamp(drag.bands + 2.5 * tanh((e.clientX - drag.x) / 260), -2.5, 2.5); this.draw(); } });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { if (drag) { drag = null; this.go(abs(this.bands) > STOP ? 'turn' : 'snap'); } });
  }

  size() {
    const { D, g } = grid;
    this.canvas.width = round(this.el.clientWidth * D);
    this.canvas.height = round(this.el.clientHeight * D);
    this.el.classList.add('drawn');
    this.first = floor(grid.edge / g);            // the thread the page's left edge falls on
    this.left = grid.edge % g;
    this.weave();
  }
  // What's different: which threads step aside and where, and which come up over the top.
  weave() {
    this.over = { up: new Map(), across: new Map() };
    this.top = []; this.grey = [];
    this.pivot = this.plan(this);
    const { canvas: { width, height }, pivot: [x, y] } = this;
    this.far = hypot(max(x, width - x), max(y, height - y));
  }
  aside(way, n, a, b) { const m = this.over[way]; m.has(n) ? m.get(n).push([a, b]) : m.set(n, [[a, b]]); }
  // A patch of cells in a weave of its own, with its threads running on a little at each side.
  patch(c0, c1, r0, r1, weave, arm, armUp = arm) {
    for (let c = c0; c < c1; c++) this.aside('up', c, r0 - armUp, r1 + armUp);
    for (let r = r0; r < r1; r++) this.aside('across', r, c0 - arm, c1 + arm);
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) this.top.push(weave(c - c0, r - r0) ? [false, r, c, c + 1] : [true, c, r, r + 1]);
  }

  draw() {
    const { pen, canvas: { width: W, height: H }, bands, far, pivot: [px, py], left } = this, { g, D, ink } = grid;
    const wide = max(1, round(D)), off = (wide % 2) / 2, turn = bands * g / far;
    const cx = (px - left) / g, cy = py / g, X = (c) => (c - cx) * g + off, Y = (r) => (r - cy) * g + off;
    const mine = () => pen.setTransform(cos(turn), sin(turn), -sin(turn), cos(turn), px, py), theirs = () => pen.setTransform(1, 0, 0, 1, left, 0);
    const stroke = (colour, w) => { pen.strokeStyle = colour; pen.lineWidth = w; pen.stroke(); };
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, W, H);
    pen.lineCap = 'butt';

    mine();
    pen.beginPath();
    const long = far + 4 * g;
    const thread = (up, n) => {
      const at = up ? X(n) : Y(n), P = up ? Y : X, go = (u, v, start) => start ? pen.moveTo(up ? u : v, up ? v : u) : pen.lineTo(up ? u : v, up ? v : u);
      go(at, -long, true);
      for (const [a, b] of this.over[up ? 'up' : 'across'].get(n) ?? []) { go(at, P(a) - g); go(at + g / 2, P(a)); go(at + g / 2, P(b)); go(at, P(b) + g); }
      go(at, long);
    };
    for (let n = floor(cx - long / g); n <= cx + long / g; n++) thread(true, n);
    for (let n = floor(cy - long / g); n <= cy + long / g; n++) thread(false, n);
    stroke(ink.thread, wide);

    theirs();
    pen.beginPath();
    for (let x = -g; x <= W; x += g) { pen.moveTo(x + off, 0); pen.lineTo(x + off, H); }
    for (let y = 0; y <= H; y += g) { pen.moveTo(-g, y + off); pen.lineTo(W, y + off); }
    stroke(ink.site, wide);
    if (this.grey.length) { this.cells(this.grey, 0, 0); stroke(ink.page, max(2, round(g * .36))); }

    // Yours only come up through theirs once the two are in line.
    const shown = clamp((STOP - abs(bands)) / .12, 0, 1);
    if (!shown || !this.top.length) return;
    mine();
    pen.globalAlpha = shown;
    this.cells(this.top, cx, cy);
    stroke(ink.thread, max(2, round(g * .36)));
    pen.globalAlpha = 1;
  }

  cells(list, cx, cy) {
    const { pen } = this, { g, D } = grid, off = max(1, round(D)) % 2 / 2, over = g * .08;
    pen.beginPath();
    for (const [up, n, a, b] of list) {
      if (up) { const x = (n - cx + .5) * g + off; pen.moveTo(x, (a - cy) * g + off - over); pen.lineTo(x, (b - cy) * g + off + over); }
      else { const y = (n - cy + .5) * g + off; pen.moveTo((a - cx) * g + off - over, y); pen.lineTo((b - cx) * g + off + over, y); }
    }
  }

  // Turns at one speed, waits just short of true, then snaps.
  go(phase) {
    if (this.late && (phase === 'snap' || phase === 'true')) { this.late = false; this.weave(); }
    this.phase = phase; this.since = 0; this.from = this.bands;
    if (!this.on && !['true', 'held'].includes(phase)) { this.on = true; this.last = performance.now(); requestAnimationFrame((t) => this.tick(t)); }
  }
  tick(now) {
    const dt = clamp((now - this.last) / 1000, 0, .05), s = sign(this.bands) || 1;
    this.last = now; this.since += dt;
    const t = this.since;
    if (this.phase === 'pause') { if (t > .6) this.go('turn'); }
    else if (this.phase === 'turn') { this.bands = s * max(STOP, abs(this.bands) - SPEED * dt); if (abs(this.bands) <= STOP) this.go('hold'); }
    else if (this.phase === 'hold') { if (t > .1) this.go('snap'); }
    else if (this.phase === 'snap') { this.bands = this.from * max(0, 1 - t / .12) ** 3; if (t >= .12) this.go('true'); }
    this.draw();
    if (['true', 'held'].includes(this.phase)) this.on = false; else requestAnimationFrame((n) => this.tick(n));
  }
  // A save while it's moving, or a second one straight after, changes the cloth without another
  // shimmer, so hammering the key can't make it flash.
  save() {
    const now = performance.now(), settled = this.phase === 'true';
    if (still.matches) { this.weave(); this.draw(); }
    else if (settled && now - (this.kicked ?? -1e4) > 1200) { this.kicked = now; this.bands = JUMP; this.weave(); this.go('turn'); }
    else if (settled) { this.weave(); this.go('snap'); }
    else this.late = true;
  }
}
const clamp = (v, a, b) => min(b, max(a, v));

// The opening: one mend, somewhere off the middle.
let mends = 0;
const first = new Mesh($('#first'), (m) => {
  const { width: W, height: H } = m.canvas, { g, D } = grid, n = W / D < 640 ? 14 : 24;
  const c = round(W * (W / D < 640 ? .6 : .7) / g), r = round(H / 2 / g);
  m.patch(c - n / 2, c + n / 2, r - n / 2, r + n / 2, weaves[mends % weaves.length], round(n * .3));
  return [c * g + m.left, r * g];
}, 5.5);

// The join: one line of code, and the word on the site it changes. What's drawn is whatever is
// really in the page's #title.
const title = $('#title'), input = $('#word');
let mine = false;                                  // whether the word there is yours yet
const twill = (x, y) => (x + y) % 4 < 2;
function letters(text, cols, rows) {
  const fine = 6, pen = Object.assign(document.createElement('canvas'), { width: cols * fine, height: rows * fine }).getContext('2d', { willReadFrequently: true });
  const font = (px) => (pen.font = `800 ${px}px "Albert Sans", system-ui, sans-serif`);
  font(100);
  pen.letterSpacing = '-1px';
  const m = pen.measureText(text), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const px = min(cols * fine / wide, rows * fine / max(up + down, 72)) * 100;
  font(px);
  pen.letterSpacing = `${-px / 100}px`;
  pen.fillText(text, m.actualBoundingBoxLeft * px / 100, (rows * fine + (up - down) * px / 100) / 2);
  const { data } = pen.getImageData(0, 0, cols * fine, rows * fine), on = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let ink = 0;
    for (let y = 0; y < fine; y++) for (let x = 0; x < fine; x++) ink += data[((r * fine + y) * cols * fine + c * fine + x) * 4 + 3];
    if (ink > 255 * fine * fine * .5) on.push([c, r]);
  }
  return on;
}
const second = new Mesh($('#second'), (m) => {
  const { g } = grid, pad = 6, L = m.first, cols = floor((m.canvas.width - 2 * grid.edge) / g), rows = floor(m.canvas.height / g) - 2 * pad;
  input.maxLength = clamp(floor(cols / 11), 6, 10);        // as many letters as this much cloth can hold and still be read
  const on = letters(title.textContent, cols, rows), cells = mine ? m.top : m.grey, up = new Map(), across = new Map();
  for (const [x, y] of on) {
    const c = x + L, r = y + pad;
    cells.push(twill(x, y) ? [false, r, c, c + 1] : [true, c, r, r + 1]);
    if (mine) for (const [way, n, at] of [[up, c, r], [across, r, c]]) {
      const runs = way.get(n) ?? way.set(n, []).get(n), last = runs.at(-1);
      if (last && at - last[1] < 3) last[1] = at + 1; else runs.push([at, at + 1]);
    }
  }
  for (const [n, runs] of up) for (const [a, b] of runs) m.aside('up', n, a, b);
  for (const [n, runs] of across) for (const [a, b] of runs) m.aside('across', n, a, b);
  return [(L + round(cols * .62)) * g + m.left, (pad + round(rows / 2)) * g];
}, 0);

const mac = /Mac|iP/.test(navigator.platform), touch = matchMedia('(pointer: coarse)').matches;
if (!touch) $('#save').textContent = mac ? 'Save ⌘S' : 'Save Ctrl S';
const fit = () => $('.line').style.setProperty('--letters', max(1, input.value.length));
let near = false, played = false;
function save() {
  played = true;
  if (!input.value.trim()) { input.value = 'yours'; fit(); }
  title.textContent = input.value.trim();
  mine = true;
  second.save();
  if (touch) input.blur();                         // puts the keyboard away, so the word can be seen
}
input.addEventListener('input', () => { played = true; fit(); });
$('.line').addEventListener('submit', (e) => { e.preventDefault(); save(); });
addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 's') return;
  e.preventDefault();
  if (e.repeat) return;
  if (near) save(); else { mends++; first.save(); }
});
// Once, by itself: long enough to read their word, then yours.
new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !played) setTimeout(() => { if (near && !played) save(); }, 1100); }, { threshold: .75 }).observe($('#second'));

// The steps: your threads go down through bands of theirs, over and under, in a different old
// weave at each one. They're sewn as you reach them: slowly through, a pause, then a tug that
// pulls them tight and sends a ripple off along the site's own lines.
const plain = [
  (x, y) => (x + y) % 2,                                  // plain
  (x, y) => (x + y) % 4 < 2,                              // twill
  (x, y) => ((x >> 1) + (y >> 1)) % 2,                    // basket
  (x, y) => ((x < 4 ? x : 7 - x) + y) % 4 < 2,            // herringbone
  (x, y) => (x * 3 + y) % 4 !== 0,                        // satin
];
const WARP = 8, WEFT = 6;                                 // your threads; theirs in each band
const LAG = .03, HOLD = .07, TUG = .1;                    // seconds: between one thread and the next, before the tug, and the tug

class Sewing {
  constructor(el, nth) {
    Object.assign(this, { el, nth, legs: [], pace: [], on: false });
    const svg = el.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('aria-hidden', 'true');
    [this.theirs, this.yours] = ['theirs', 'yours'].map((name) => { const path = svg.appendChild(document.createElementNS(svg.namespaceURI, 'path')); path.setAttribute('class', name); return path; });
    el.classList.add('woven');
  }
  size() {
    const { el } = this, { D, g, edge } = grid, step = g / D, thin = max(1, round(D)) / D, snap = (v) => round(v * D) / D + thin / 2;
    el.style.setProperty('--warp', `${(WARP - 1) * step}px`);
    el.style.setProperty('--weft', `${(WEFT - 1) * step}px`);
    const box = el.getBoundingClientRect(), page = box.top + scrollY, tops = [...el.querySelectorAll('li')].map((li) => li.getBoundingClientRect().top - box.top);
    tops.push(box.height - (WEFT - 1) * step);
    Object.assign(this, { step, gap: thin + .6, left: snap(box.left) - box.left, from: -edge / D, to: box.width + edge / D, bands: tops.map((y) => snap(y + page) - page) });
    this.start = this.bands[0] - step * 3;
    this.end = this.bands.at(-1) + (WEFT + 2) * step;
    for (const path of [this.theirs, this.yours]) path.setAttribute('stroke-width', thin);
    this.draw(performance.now());
  }
  over(band, c, r) { return plain[(this.nth + band) % plain.length](c, r); }

  // How far down leg n reaches before the tug, and where the tug leaves it.
  through(n) { return this.bands[n] + (WEFT - .4) * this.step; }
  rest(n) { return n < 0 ? this.start - this.step : n === this.bands.length - 1 ? this.end : this.bands[n] + (WEFT + 1.5) * this.step; }
  // When leg n is tugged, in seconds from its start.
  tugged(n) { return (.4 + (this.bands[n] - this.rest(n - 1)) / 900) * (this.pace[n] ?? 1) + LAG * (WARP - 1) + HOLD; }

  draw(now) {
    const { step, gap, left, bands, legs, start, end, from, to } = this, n = legs.length - 1, t = n < 0 ? 0 : (now - legs[n]) / 1000;
    const since = bands.map((_, i) => (i > n ? -1 : (now - legs[i]) / 1000 - this.tugged(i) - TUG));       // since each band was pulled tight

    let d = '';
    for (let c = 0; c < WARP; c++) {
      let tip = this.rest(-1);
      if (n >= 0) {
        const tug = this.tugged(n), u = clamp((t - LAG * c) / (tug - HOLD - LAG * (WARP - 1)), 0, 1), before = this.rest(n - 1);
        tip = before + (this.through(n) - before) * (1 - (1 - u ** 1.5) ** 2.6);
        if (t > tug) tip = this.through(n) + (this.rest(n) - this.through(n)) * (1 - (1 - min(1, (t - tug) / TUG)) ** 3);
      }
      if (tip <= start) continue;
      const x = left + c * step;
      d += `M${x - step / 2} ${start - step}L${x} ${start}`;
      let cut = false;
      for (let i = 0; i < bands.length && !cut; i++) {
        for (let r = 0; r < WEFT; r++) {
          const y = bands[i] + r * step;
          if (this.over(i, c, r)) continue;
          if (tip <= y + gap) { d += `V${min(tip, y - gap)}`; cut = true; break; }
          d += `V${y - gap}M${x} ${y + gap}`;
        }
        // Between two bands a thread is a string: pulled tight, it shivers.
        const s = since[i + 1];
        if (!cut && s > 0 && s < 1.2) {
          const top = bands[i] + WEFT * step, foot = bands[i + 1] - step, out = 2.6 * step * Math.exp(-s / .26) * sin(s * 46 + c * .25);
          d += `V${top}Q${x + out} ${(top + foot) / 2} ${x} ${foot}`;
        }
      }
      if (!cut) d += tip >= end - .01 ? `V${end}l${-step / 2} ${step}` : `V${tip}`;
    }
    this.yours.setAttribute('d', d);

    d = '';
    bands.forEach((top, i) => {
      for (let r = 0; r < WEFT; r++) {
        const y = top + r * step;
        d += `M${from} ${y}`;
        for (let c = 0; c < WARP; c++) if (this.over(i, c, r)) { const x = left + c * step; if (this.reached(i, c, r, now)) d += `H${x - gap}M${x + gap} ${y}`; }
        const s = since[i] - r * .009, a = left + WARP * step, at = a + s * 1500, w = 80;                      // the ripple, running right
        if (s > 0 && at - 2.5 * w < to) for (let x = max(a, at - 2.5 * w); x < min(to, at + 2.5 * w); x += 5) {
          const u = (x - at) / w;
          d += `L${x} ${y + .8 * step * Math.exp(-u * u) * cos(u * 3.4) * Math.exp(-(at - a) / 1100) * min(1, (x - a) / 40)}`;
        }
        d += `L${to} ${y}`;
      }
    });
    this.theirs.setAttribute('d', d);
    return n >= 0 && t < this.tugged(n) + TUG + max(1.2, (to - left + 200) / 1500 + .15);
  }
  // Whether thread c has gone over line r of band i yet, so theirs only parts for a thread that's there.
  reached(i, c, r, now) {
    const n = this.legs.length - 1;
    if (i !== n) return i < n;
    const u = clamp(((now - this.legs[n]) / 1000 - LAG * c) / (this.tugged(n) - HOLD - LAG * (WARP - 1)), 0, 1), before = this.rest(n - 1);
    return before + (this.through(n) - before) * (1 - (1 - u ** 1.5) ** 2.6) > this.bands[i] + r * this.step - this.gap;
  }

  // Starts the next leg once its band is well in view and the last one has been tugged. What's
  // already gone by, or everything if you'd rather not have motion, is simply there.
  look() {
    const now = performance.now(), { legs, bands } = this, n = legs.length;
    if (n === bands.length) return;
    const y = this.el.getBoundingClientRect().top + bands[n];
    if (still.matches || y < 0) { legs.push(-1e9); this.draw(now); return this.look(); }
    if (y < innerHeight * .72 && (!n || (now - legs[n - 1]) / 1000 > this.tugged(n - 1) + TUG)) { this.pace[n] = clamp(y / (innerHeight * .6), .3, 1); legs.push(now); this.run(); }   // hurries if you've got ahead of it
  }
  run() {
    if (this.on) return;
    this.on = true;
    const frame = (now) => { this.look(); if (this.draw(now)) requestAnimationFrame(frame); else this.on = false; };
    requestAnimationFrame(frame);
  }
}
const sewn = [...document.querySelectorAll('.weave')].map((el, i) => new Sewing(el, i * 6));
const steps = () => { for (const s of sewn) { s.size(); s.look(); } };
addEventListener('scroll', () => { for (const s of sewn) s.look(); }, { passive: true });

function layout() {
  setGrid();
  for (const m of [first, second]) { m.size(); m.draw(); }
  steps();
  for (const block of document.querySelectorAll('pre')) block.tabIndex = block.scrollWidth > block.clientWidth ? 0 : -1;   // reachable by keyboard when there's something to scroll
}
layout();
document.fonts?.load('800 100px "Albert Sans"').then(layout);
new ResizeObserver(layout).observe($('.open'));
for (const { el } of sewn) new ResizeObserver(steps).observe(el);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', layout);
if (!still.matches) first.go('pause');

for (const button of document.querySelectorAll('[data-copy]')) {
  const told = button.nextElementSibling;              // outside the button, and empty until there's news, so it's read out
  let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    told.textContent = '';
    const done = await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent).then(() => 'Copied', () => 'Copy failed');
    requestAnimationFrame(() => (told.textContent = done));
    timer = setTimeout(() => (told.textContent = ''), 2000);
  });
}
