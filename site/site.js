// The page works without any of this: the HTML is already the finished page. With it, each black patch
// waits until you've had time to read what it covers.
const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const site = $('.site'), line = $('.line'), nobody = $('#nobody'), see = $('#see'), pieces = $('#pieces');
const OUT = 'cubic-bezier(.23, 1, .32, 1)', INOUT = 'cubic-bezier(.77, 0, .175, 1)';

// Counts only the time the tab is being looked at.
const wait = (ms) => new Promise((done) => {
  let left = ms, from = 0, timer;
  const go = () => { from = performance.now(); timer = setTimeout(end, left); };
  const end = () => { document.removeEventListener('visibilitychange', flip); done(); };
  const flip = () => { if (document.hidden) { clearTimeout(timer); left -= performance.now() - from; } else go(); };
  document.addEventListener('visibilitychange', flip);
  if (!document.hidden) go();
});

// ---- A patch's word fills its patch ----------------------------------------------------------------

// As tall as asked, then squeezed on the font's own width axis until it fits; smaller only if that isn't enough.
function fill(patch, tall, room) {
  const word = patch.firstElementChild, wide = (v) => { patch.style.fontStretch = `${v}%`; return word.offsetWidth; };
  word.style.fontSize = `${tall}px`;
  if (wide(125) <= room) return;
  const least = wide(75);
  if (least > room) { word.style.fontSize = `${tall * room / least}px`; return; }
  let lo = 75, hi = 125;
  while (hi - lo > .4) { const mid = (lo + hi) / 2; if (wide(mid) > room) hi = mid; else lo = mid; }
  wide(lo);
}
function fit() {
  const small = $('#nobody .patch'), one = parseFloat(getComputedStyle(nobody).fontSize);
  fill(small, one, small.offsetWidth - .2 * one);
  const slab = $('#see .patch'), tall = slab.offsetHeight, room = see.clientWidth - 2 * parseFloat(getComputedStyle(see).paddingLeft);
  fill(slab, tall / .88, room);
}

// ---- The opening -----------------------------------------------------------------------------------

const rule = document.head.appendChild(document.createElement('style'));    // really is the page's CSS
const save = (css) => { line.classList.add('saved'); rule.textContent = css; };
const type = (deg) => { line.classList.remove('saved'); line.querySelector('b').textContent = deg; };

// The black line leaves its place, comes up at you, and is slapped onto the page.
function slap() {
  const patch = $('#nobody .patch'), a = line.getBoundingClientRect();
  nobody.classList.add('on'); line.classList.add('gone');
  const b = patch.getBoundingClientRect(), x = a.x + a.width / 2 - b.x - b.width / 2, y = a.y + a.height / 2 - b.y - b.height / 2;
  patch.animate([
    { translate: `${x}px ${y}px`, rotate: '0deg', scale: `${a.width / patch.offsetWidth} ${a.height / patch.offsetHeight}`, easing: 'cubic-bezier(.3, .6, .4, 1)' },
    { translate: '1% -7%', rotate: '-6.5deg', scale: '1.13 1.13', offset: .68, easing: 'cubic-bezier(.6, 0, 1, .7)' },
    { translate: '0 0', rotate: '-3deg', scale: '1 1' },
  ], { duration: 340 });
  site.animate({ translate: ['0 0', '0 .4rem', '0 0'], offset: [0, .22, 1], easing: ['ease-out', OUT] }, { duration: 320, delay: 332 });
}

let over = false;
function settle() {
  if (over) return;
  over = true; site.classList.add('righted'); rule.remove(); line.classList.add('gone'); nobody.classList.add('on');
}
async function opening() {
  const beats = still.matches
    ? [[1600, () => { line.classList.add('gone'); nobody.classList.add('on'); }]]
    : [[1000, () => save('.site { rotate: 9deg }')],
       [1450, () => type(0)],
       [420, () => { site.classList.add('righted'); save('.site { rotate: 0deg }'); }],
       [430, slap]];
  for (const [ms, step] of beats) { await wait(ms); if (over) return; step(); }
  over = true;
}

// ---- Further down ----------------------------------------------------------------------------------

// Runs once, when nearly all of `el` is on screen, or above the bottom `margin` of it. Already gone by? Then it's done.
function arrive(el, margin, play, done) {
  new IntersectionObserver(([e], io) => {
    if (e.boundingClientRect.bottom < 0) { io.disconnect(); done(); }
    else if (e.intersectionRatio >= .9) { io.disconnect(); play(); }
  }, { rootMargin: `0px 0px -${margin}% 0px`, threshold: .9 }).observe(el);
}
const fade = (el) => el.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease' });

async function seeIt() {
  await wait(1100);
  const slab = $('#see .patch'); see.classList.add('on');
  if (still.matches) fade(slab);
  else slab.animate({ translate: ['104% -6%', '0 0'], rotate: ['-7deg', '-3deg'] }, { duration: 420, easing: OUT });
}
async function swap() {
  await wait(350);
  const [theirs, yours] = $('#pieces li:nth-child(3)').children;
  if (still.matches) { pieces.classList.add('on'); fade(yours); return; }
  pieces.classList.add('on');                                                // which hides theirs, once it's out
  theirs.animate({ translate: ['0 0', '110vw 0'], visibility: ['visible', 'visible'] }, { duration: 420, easing: INOUT });
  yours.animate({ translate: ['-101% 0', '0 0'] }, { duration: 380, delay: 290, easing: OUT, fill: 'backwards' });
}

// The last line of the page, taken at its word.
const last = $('.last'), breaks = $('#break');
breaks.addEventListener('click', () => {
  const broken = !last.style.rotate;
  last.classList.toggle('righted', !broken); last.style.rotate = broken ? '9deg' : '';
  breaks.textContent = broken ? 'fix it' : 'break it';
});

// ---- Copy ------------------------------------------------------------------------------------------

for (const button of document.querySelectorAll('[data-copy]')) {
  const told = button.nextElementSibling, code = document.getElementById(button.dataset.copy); let timer;
  button.addEventListener('click', async () => {
    clearTimeout(timer); told.textContent = '';
    let word = 'Copied';
    try { await navigator.clipboard.writeText(code.textContent); }
    catch { getSelection().selectAllChildren(code); word = 'Selected'; }                // one key away, at least
    requestAnimationFrame(() => { told.textContent = word; });
    timer = setTimeout(() => { told.textContent = ''; }, 2500);
  });
}

// ---- Start -----------------------------------------------------------------------------------------

const fonts = Promise.all(['100px "Old Standard TT"', '800 100px "Mona Sans"'].map((f) => document.fonts.load(f)));
fonts.then(fit, () => {});
await Promise.race([fonts.catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
fit();
new ResizeObserver(fit).observe(document.body);
arrive($('#see .under'), 0, seeIt, () => see.classList.add('on'));
arrive($('#pull'), 5, swap, () => pieces.classList.add('on'));
if (scrollY > 40) settle();
else { addEventListener('scroll', () => { if (scrollY > 40) settle(); }, { passive: true }); opening(); }
