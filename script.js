const pages = [...document.querySelectorAll('.page')];
const bar = document.querySelector('.bar');
const garland = document.querySelector('.garland');
const next = document.getElementById('next');
const zoom = document.getElementById('zoom');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const last = pages.length - 1;
const blossom = '<svg viewBox="0 0 52 52" aria-hidden="true"><use href="#blossom"/></svg>';
let at = 0;

garland.innerHTML = blossom.repeat(last);

// Дараагийн хуудасны зургийг урьдчилж татна, бусад нь хүлээнэ.
const warm = i => pages[i]?.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });

function paint() {
  bar.hidden = at === 0;
  bar.classList.toggle('last', at === last);
  next.setAttribute('aria-label', at === last ? 'Эхнээс нь үзэх' : 'Дараагийн хуудас');
  garland.setAttribute('aria-label', `${last} хуудсаас ${at}`);
  [...garland.children].forEach((f, i) => {
    f.classList.toggle('got', i < at);
    f.classList.toggle('now', i === at - 1);
  });
  Snow.tint = pages[at].matches('.white, .sky') ? 'blue' : 'white';
  Snow.words = pages[at].querySelector('.text p, .tag');
  warm(at); warm(at + 1);
}

// Цасан доор хуудсыг солино.
function show() {
  const page = pages[at];
  if (page.classList.contains('finale')) bouquet.classList.remove('open');
  pages.forEach(p => p.classList.toggle('live', p === page));
  page.scrollTop = 0;
  paint();
  page.focus({ preventScroll: true });
  if (calm.matches) { page.animate({ opacity: [0, 1] }, 200); return; }
  page.querySelectorAll('.photo img, .album img').forEach((img, i) =>
    img.animate({ scale: ['1.16', '1'] }, { duration: 1700, delay: i * 90, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' }));
  page.querySelector('.text p')?.animate({ opacity: [0, 1], translate: ['0 -22px', '0 0'] },
    { duration: 800, delay: 420, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' });
}

const ready = () => [...pages[at].querySelectorAll('img')].every(img => img.complete);

async function go(to, push = true) {
  if (to === at || !pages[to]) return;
  at = to;
  if (push) history.pushState({ at }, '');
  warm(at);
  if (calm.matches) { show(); return; }
  if (Snow.covering) return; // цас бүрхэж амжаагүй бол зөвхөн очих хуудас нь солигдоно
  Snow.finish();
  await Snow.fall(show, ready);
}

const forward = () => go(at === last ? 0 : at + 1);
const back = () => at > 0 && go(at - 1);

function burst(x, y, n) {
  if (calm.matches) return;
  const colors = ['#b81d52', '#2430a8', '#f8e88c', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = 'petal';
    p.innerHTML = blossom;
    p.style.cssText = `left:${x}px;top:${y}px;--p:${colors[i % 4]}`;
    document.body.append(p);
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * Math.min(innerWidth, 620) * .45;
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
    p.animate([
      { transform: 'scale(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(1) rotate(120deg)`, opacity: 1, offset: .4, easing: 'ease-in' },
      { transform: `translate(${dx * 1.15}px,${dy + innerHeight * .55}px) scale(.7) rotate(340deg)`, opacity: 0 }
    ], { duration: 2200 + Math.random() * 1200, easing: 'ease-out' }).finished.then(() => p.remove());
  }
}

// Дарах: баруун тал нь урагш, зүүн захын хэсэг нь буцна.
let swiped = false;
document.getElementById('book').addEventListener('click', e => {
  if (swiped) { swiped = false; return; }
  if (e.target.closest('[data-next]')) { forward(); return; }
  if (e.target.closest('button')) return;
  if (e.clientX < innerWidth * .28) back();
  else if (at < last) forward();
});

const middle = b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
next.addEventListener('click', forward);
document.getElementById('prev').addEventListener('click', back);

let start = null;
addEventListener('touchstart', e => {
  swiped = false;
  start = e.touches.length === 1 ? e.touches[0] : null;
}, { passive: true });
addEventListener('touchend', e => {
  if (!start || zoom.open) return;
  const t = e.changedTouches[0], dx = t.clientX - start.clientX, dy = t.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  swiped = true;
  if (dx > 0) back();
  else if (at < last) forward();
}, { passive: true });

addEventListener('keydown', e => {
  if (zoom.open) return;
  if (e.key === 'ArrowRight' && at < last) forward();
  if (e.key === 'ArrowLeft') back();
});
addEventListener('popstate', e => {
  if (zoom.open) zoom.close();
  go(e.state?.at ?? 0, false);
});

// Гурван царай
const words = [...document.querySelectorAll('.word')];
const faces = [...document.querySelectorAll('.faces img')];
words.forEach((w, i) => w.addEventListener('click', () => {
  words.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  faces.forEach((f, j) => f.classList.toggle('on', i === j));
}));

// Дээш доошоо харсан селфи
const flip = document.querySelector('.flip');
flip.addEventListener('click', () => flip.classList.toggle('turned'));

// Цомог
document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
  const from = b.querySelector('img'), to = zoom.querySelector('img');
  to.src = from.src; to.alt = from.alt;
  zoom.showModal();
}));
zoom.addEventListener('click', () => zoom.close());

// Баглаа: [x%, y%, өргөн%, дэлбээ, гол]
const bouquet = document.querySelector('.bouquet');
const spots = [[17, 27, 30, '#b81d52'], [83, 27, 30, '#b81d52'], [30, 10, 27, '#f8e88c'], [70, 10, 27, '#f8e88c'], [50, 4, 25, '#2430a8'],
  [8, 41, 22, '#f8e88c'], [92, 41, 22, '#f8e88c'], [24, 49, 28, '#2430a8'], [76, 49, 28, '#2430a8'], [50, 58, 26, '#b81d52'], [50, 30, 34, '#b81d52']];
document.querySelector('.flowers').innerHTML = spots.map(([x, y, w, p], n) =>
  `<i style="left:${x}%;top:${y}%;width:${w}%;--n:${n};--p:${p}">${blossom}</i>`).join('');
bouquet.addEventListener('click', () => {
  if (bouquet.classList.contains('open')) { const r = middle(bouquet); burst(r[0], r[1] * .85, 14); return; }
  bouquet.classList.add('open');
  const [x, y] = middle(bouquet);
  setTimeout(() => burst(x, y * .85, 28), calm.matches ? 0 : 600);
});

pages.forEach(p => { p.tabIndex = -1; });
history.replaceState({ at: 0 }, '');
pages[0].classList.add('live');
paint();
