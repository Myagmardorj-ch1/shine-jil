// Цас: хуудас шилжихэд битүү орж, бусад үед цөөхөн ширхэг хаялна.
const Snow = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, light = [], tint = 'white', words = null, fall = null, raf = 0, before = 0;

  // Зургаан мөчирт ширхгийг нэг удаа зураад дахин ашиглана.
  function crystal(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const k = c.getContext('2d');
    k.translate(64, 64);
    k.strokeStyle = color; k.lineWidth = 7; k.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      k.rotate(Math.PI / 3);
      k.beginPath();
      k.moveTo(0, 0); k.lineTo(0, -56);
      k.moveTo(-15, -50); k.lineTo(0, -36); k.lineTo(15, -50);
      k.moveTo(-12, -30); k.lineTo(0, -19); k.lineTo(12, -30);
      k.stroke();
    }
    return c;
  }
  const art = { white: crystal('#ffffff'), blue: crystal('#a4c6ef') };

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * d; canvas.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    light = Array.from({ length: Math.round(Math.min(26, W / 24)) }, () => (
      { x: rnd(0, W), y: rnd(0, H), s: rnd(8, 19), v: rnd(22, 50), p: rnd(0, 6), r: rnd(-.6, .6), a: 0 }));
  }

  function stamp(img, x, y, s, turn) {
    g.save(); g.translate(x, y); g.rotate(turn);
    g.drawImage(img, -s / 2, -s / 2, s, s);
    g.restore();
  }

  function build() {
    const pad = 90, band = H + pad * 2, puffs = [], flakes = [];
    for (const edge of [0, band]) for (let x = -20; x < W + 40; x += 30) puffs.push([x + rnd(-8, 8), edge + rnd(-14, 14), rnd(26, 50)]);
    const gap = Math.max(46, Math.sqrt(W * band / 260)), many = W * H / 2600 | 0;
    for (let y = 10, row = 0; y < band; y += gap * .86, row++) for (let x = row % 2 * gap / 2; x < W + gap / 2; x += gap)
      flakes.push({ x: x + rnd(-9, 9), y: y + rnd(-9, 9), s: rnd(22, 54), r: rnd(-2, 2), p: rnd(0, 6), c: 'blue' });
    // Ирмэгээс түрүүлж, хоцорч унах ширхгүүд
    for (let i = 0; i < Math.min(130, many * .6); i++) {
      const out = rnd(0, 1) ** 1.6 * 190 + 10;
      flakes.push({ x: rnd(-10, W + 10), y: i % 2 ? band + out : -out, s: rnd(14, 46), r: rnd(-2, 2), p: rnd(0, 6), c: i % 3 ? 'white' : 'blue' });
    }
    return { pad, band, puffs, flakes };
  }

  function curtain(top, time) {
    const { band, puffs, flakes } = fall.look;
    g.fillStyle = '#f1f7fe';
    g.fillRect(0, top, W, band);
    g.beginPath();
    for (const [x, y, r] of puffs) { g.moveTo(x + r, top + y); g.arc(x, top + y, r, 0, 7); }
    g.fill();
    for (const f of flakes) {
      const y = top + f.y;
      if (y > -40 && y < H + 40) stamp(art[f.c], f.x + Math.sin(time * 2 + f.p) * 7, y, f.s, f.p + time * f.r);
    }
  }

  const smooth = t => t * t * (3 - 2 * t);
  const COVER = 720, CLEAR = 820, PATIENCE = 1800;

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min((now - before) / 1000, .05), time = now / 1000;
    before = now;
    g.clearRect(0, 0, W, H);
    const r = words?.getBoundingClientRect();
    for (const f of light) {
      f.y += f.v * dt;
      if (f.y > H + 20) { f.y = -20; f.x = rnd(0, W); }
      const x = f.x + Math.sin(time * .8 + f.p) * 16, m = f.s;
      const over = r && x > r.left - m && x < r.right + m && f.y > r.top - m && f.y < r.bottom + m;
      f.a += ((over ? .12 : .85) - f.a) * Math.min(1, dt * 5); // бичгэн дээгүүр бүдгэрнэ
      g.globalAlpha = f.a;
      stamp(art[tint], x, f.y, f.s, f.p + time * f.r);
    }
    g.globalAlpha = 1;
    if (!fall) return;
    fall.start ??= now;
    const { pad, band } = fall.look, hidden = -band - 210, covered = -pad, gone = H + 210;
    const t = now - fall.start;
    if (!fall.swapped) {
      curtain(hidden + (covered - hidden) * smooth(Math.min(1, t / COVER)), time);
      // Дараагийн зураг ачаалж дуустал цас бүрхээстэй хүлээнэ.
      if (t >= COVER && (fall.ready() || t > COVER + PATIENCE)) { swap(); fall.start = now; }
    } else {
      const k = Math.min(1, t / CLEAR);
      curtain(covered + (gone - covered) * smooth(k), time);
      if (k === 1) finish();
    }
  }

  function swap() { if (!fall.swapped) { fall.swapped = true; fall.swap(); } }
  function finish() {
    if (!fall) return;
    swap();
    clearTimeout(fall.guard);
    const { done } = fall;
    fall = null;
    done();
  }
  function run() {
    cancelAnimationFrame(raf);
    if (document.hidden || still.matches) { g.clearRect(0, 0, W, H); finish(); return; }
    before = performance.now();
    raf = requestAnimationFrame(step);
  }

  size(); run();
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);

  return {
    get covering() { return !!fall && !fall.swapped; },
    set tint(v) { tint = v; },
    set words(el) { words = el; },
    finish,
    fall: (swapPage, ready) => new Promise(done => {
      fall = { look: build(), swap: swapPage, ready, done, swapped: false, guard: setTimeout(finish, 6000) };
      if (document.hidden) finish();
    })
  };
})();
