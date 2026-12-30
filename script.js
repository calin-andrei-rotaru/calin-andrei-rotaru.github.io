"use strict";
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const BRONZE = "#6f4120", SILVER = "#c3cdd4", GOLD = "#edb92e", INK = "#17212e", PAPER = "#fff";
function fit(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  const g = canvas.getContext("2d");
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  return [g, w, h];
}
// Calls draw(seconds) on every frame while the element is on screen and motion is on.
let paused = calm;
const loops = [];
function loop(el, draw) {
  const me = {on: false, id: 0, clock: 0, last: 0};
  const tick = now => {
    me.clock += Math.min(50, now - me.last) / 1000;
    me.last = now;
    draw(me.clock);
    me.id = me.on && !paused ? requestAnimationFrame(tick) : 0;
  };
  me.wake = () => { if (me.on && !paused && !me.id) { me.last = performance.now(); me.id = requestAnimationFrame(tick); } };
  me.redraw = () => { if (!me.id) draw(me.clock); };
  new IntersectionObserver(([e]) => { me.on = e.isIntersecting; me.wake(); }).observe(el);
  loops.push(me);
  return me;
}

// Career. The same blocks rebuild themselves into what I did at each job.
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const N = 480;
const bits = Array.from({length: N}, () => ({x: rnd(), y: rnd(), v: rnd(), vx: .008 + rnd() * .022, sway: rnd() * 6.28, spin: rnd() * 6.28, wait: rnd() * .45, px: 0, py: 0}));
const mix = (a, b, t) => a + (b - a) * t;
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
// Points around a car seen from above, 44 of them: 34 for the body, 10 for the windows.
const carPoint = (k, L = 3.1, H = 1.45) => {
  if (k >= 34) return [(k < 39 ? .62 : -.75), (((k - 34) % 5) - 2) * .24];
  const at = k / 34 * 2 * (L + H), x = at < L ? at : at < L + H ? L : at < 2 * L + H ? 2 * L + H - at : 0, y = at < L ? 0 : at < L + H ? at - L : at < 2 * L + H ? H : 2 * (L + H) - at;
  return [(x - L / 2) * (Math.abs(y - H / 2) > .7 ? .93 : 1), y - H / 2];
};
const TILES = ["#0a5a4a", "#28399a", "#005d83", "#3a4532"], NAMES = ["Clean Import", "Support Assistant", "Aer Iași", "RetroVault"];
const inApp = (c, r) => r < 2 ? 1 : c < 5 && r > 2 ? (r % 3 === 2 ? 0 : 2) : c > 5 && r > 2 && r < 7 && (c - 6) % 6 < 5 ? 3 + Math.floor((c - 6) / 6) : c > 5 && r > 8 && (c - 6) % 3 < 2 && 20 - r <= [4, 7, 5, 9, 8, 11][Math.floor((c - 6) / 3)] ? 6 : 0;
// Each scene places block i: o.x, o.y, o.w, o.h, turn o.r, colour o.c, opacity o.a. T is time, q runs from 0 to 1 while the scene is up.
const SCENES = [
  function loose(o, i, d, T, q, A) {
    const drift = (d.x + T * d.vx) % 1.08 - .04;
    o.x = (A.small ? drift : i % 4 ? .66 + drift * .36 : drift) * A.W;
    o.y = ((A.small ? mix(Math.min(.86, under.start / A.H), 1, d.y) : i % 4 ? d.y : d.y < .5 ? d.y * .16 : .9 + (d.y - .5) * .2) + Math.sin(T * .35 + d.sway) * .018) * A.H;
    const s = 3 + d.v * d.v * (A.small ? 8 : 15);
    o.w = s * (1 + hash(i) * 1.8); o.h = s; o.r = d.spin + T * d.vx * 12;
    o.c = d.v > .6 ? "#ffd9b0" : "#e0965a"; o.a = .45 + d.v * .5;
    // Keep clear of the headline.
    if (!A.small) o.a *= clamp(Math.max((o.x / A.W - .72) * 12, (.1 - o.y / A.H) * 14, (o.y / A.H - .9) * 14));
  },
  function headlights(o, i, d, T, q, A) {
    const X = x => A.cx + (x - 8) * A.u, Y = y => A.cy + (y - 4.5) * A.u, u = A.u;
    const cx = 11.4 - 3 * Math.sin(T * .5), cy = 3.3, ex = 1.7, ey = 5.7, lx = ex + 1.7;
    o.r = 0; o.a = 1; o.w = o.h = u * .16;
    if (i < 88) {
      const other = i >= 44, [x, y] = carPoint(i % 44);
      o.x = X((other ? cx - x : ex + x)); o.y = Y((other ? cy : ey) + y); o.w = o.h = u * .24; o.c = other ? "#8fd0ff" : "#fff";
    } else if (i < 100) {
      const t = ((i - 88) / 12 + T * .25) % 1;
      o.x = X(mix(ex + 1.2, cx - 1.6, t)); o.y = Y(mix(ey - .8, cy + .7, t) - Math.sin(t * 3.14) * .2); o.c = "#8fd0ff"; o.a = Math.sin(t * 3.14); o.w = o.h = u * .13;
    } else if (i < 172) {
      const lane = (i - 100) % 3, n = Math.floor((i - 100) / 3), x = ((n / 24 * 17 - T * 2.2) % 17 + 17) % 17 - .5;
      o.x = X(x); o.y = Y([1.9, 4.5, 7.1][lane]); o.w = u * (lane === 1 ? .42 : .62); o.h = u * .08; o.c = "#64758a"; o.a = clamp(x * 2) * clamp((16 - x) * 2) * (lane === 1 && n % 2 ? 0 : 1);
    } else {
      // The beam: rings of LiDAR points that go dark around the other car.
      const k = i - 172, ring = Math.floor(k / 22), th = ((k % 22) / 21 - .5) * .84 - .05, rad = 1 + ring * .86;
      const x = lx + Math.cos(th) * rad, y = ey + Math.sin(th) * rad, to = Math.atan2(cy - ey, cx - lx), far = Math.hypot(cx - lx, cy - ey);
      const shade = Math.abs(th - to) < Math.asin(Math.min(.9, 1.15 / far)) && rad > far - 2.4, scan = Math.max(0, 1 - Math.abs(((T * 6) % 18) - rad) / 1.6);
      o.x = X(x); o.y = Y(y); o.w = o.h = u * (.13 + .1 * scan); o.c = shade ? "#3b4c60" : "#ffdf94"; o.a = shade ? .55 : clamp(1.05 - rad / 17 + scan * .4);
    }
  },
  function tests(o, i, d, T, q, A) {
    const c = i % 24, r = Math.floor(i / 24), s = A.cell, at = (c + r) / 42 * .8 + d.v * .12, since = q * 1.15 - at;
    const seg = (x, y, X, Y) => { const t = clamp(((c - x) * (X - x) + (r - y) * (Y - y)) / ((X - x) ** 2 + (Y - y) ** 2)); return Math.hypot(c - x - t * (X - x), r - y - t * (Y - y)); };
    const tick = Math.min(seg(5, 10, 10, 15), seg(10, 15, 19, 4)) < 1.45, bad = d.v > .95 && since < .16;
    o.x = A.gx + (c + .5) * s; o.y = A.gy + (r + .5) * s; o.r = 0; o.a = 1;
    const size = since > 0 ? .88 : .3 + .12 * Math.sin(T * 5 - (c + r) * .5);
    o.w = o.h = s * size; o.c = since <= 0 ? "#7c8b98" : bad ? "#b4431f" : tick ? "#0b7a55" : "#9dabb6";
  },
  function apps(o, i, d, T, q, A) {
    const c = i % 24, r = Math.floor(i / 24), s = A.cell, part = inApp(c, r);
    const go = part ? 1 - ease(clamp(q * 1.7 - [0, 0, .15, .3, .42, .54, .6][part])) : 0;
    o.x = A.gx + (c + .5) * s + [0, 0, -9, 0, 0, 0, 0][part] * s * go; o.y = A.gy + (r + .5) * s + [0, -7, 0, -9, -9, -9, 8][part] * s * go;
    o.r = 0; o.a = part ? 1 - go * .7 : .5; o.w = o.h = part ? s * (part === 2 ? .9 : 1) + (part === 2 ? 0 : .6) : s * .14;
    o.c = part === 1 ? (r === 0 && c < 3 ? "#edb92e" : INK) : part === 2 ? "#8b9cab" : part === 6 ? (c > 20 ? "#edb92e" : "#2f6d9e") : part ? (r === 3 ? "#5d7284" : "#c9d3da") : "#8b9cab";
  },
  function loads(o, i, d, T, q, A) {
    // Eight lanes of scheduled loads run past the "now" line. A failed one is caught and fixed.
    const lane = i % 8, col = Math.floor(i / 8), cw = A.w / 60, move = T * (2.2 + lane % 3 * .5), at = Math.floor(move) + col, x = col - (move % 1);
    const span = 9 + lane * 5 % 7, job = Math.floor(at / span) * 13 + lane, on = at % span < 3 + hash(job) * (span - 4), done = x < 39, bad = hash(job + .5) > .84;
    const h = A.h / 8 * .56;
    o.x = A.x + (x + .5) * cw; o.y = A.y + (lane + .5) * A.h / 8; o.r = 0; o.w = on ? cw + .6 : 2; o.h = on ? h * (done ? 1 : .34) : 2;
    o.a = clamp(x / 4) * clamp((59 - x) / 3) * (on ? 1 : .4); o.c = !on ? "#9fb2c1" : !done ? "#7d95a8" : bad ? (x > 30 ? "#ff8f5c" : "#edb92e") : "#dbe5ec";
  },
  function move(o, i, d, T, q, A) {
    // Services leave the old system in any shape and arrive in one.
    const t = (i / N + T * .035) % 1, s = Math.min(A.w * .3 / 10, A.h * .8 / 16), slot = i % 160;
    const lx = A.x + (.02 + d.x * .28) * A.w, ly = A.cy + (d.y - .5) * s * 15, rx = A.x + A.w - s * (9.5 - slot % 10), ry = A.cy + (Math.floor(slot / 10) - 7.5) * s;
    const k = ease(ramp(t, .33, .66)), gate = Math.sin(k * 3.14);
    o.x = mix(lx, rx, k) + Math.sin(T + d.sway) * 3 * (1 - k); o.y = mix(ly, ry, k) + (A.cy + (d.y - .5) * s * 4 - mix(ly, ry, k)) * gate * .75;
    const tidy = ramp(k, .4, .6);
    o.r = (d.spin - 3.14) * .5 * (1 - tidy); o.w = s * mix(.35 + d.v * 1.2, .86, tidy); o.h = s * mix(.35 + hash(i) * .8, .86, tidy);
    o.c = k > .5 ? "#fff" : "#7a2f0c"; o.a = Math.min(clamp(t * 14), clamp((1 - t) * 14));
  },
  function projects(o, i, d, T, q, A) {
    const tile = i % 4, k = Math.floor(i / 4), c = k % 12, r = Math.floor(k / 12), gap = A.small ? 16 : 34, s = Math.min((A.w - gap) / 24, (A.h - gap - (A.small ? 34 : 56)) / 20);
    const w = s * 24 + gap, h = s * 20 + gap + (A.small ? 18 : 26);
    o.x = A.cx - w / 2 + (tile % 2) * (s * 12 + gap) + (c + .5) * s; o.y = A.cy - h / 2 + (tile > 1) * (s * 10 + gap + (A.small ? 18 : 26)) + (r + .5) * s + Math.sin(T * 1.1 + tile * 1.6) * 5;
    o.r = 0; o.a = 1; o.w = o.h = s + .6;
    const light = [r === 2 && c > 0 && c < 8 || r > 3 && r < 9 && r % 2 === 0 && c > 0 && c < 11, c < 3 && r % 2 === 1 || r === 3 && c > 4 && c < 10 || r === 7 && c > 4 && c < 8, r === Math.round(6 - 2.6 * Math.sin(c * .75)), (c === 4 || c === 7) && r > 2 && r < 7 || r === 7 && c > 3 && c < 8][tile];
    o.c = light ? ["#8fe0c6", "#aebcff", "#8fdcff", "#c6d977"][tile] : TILES[tile];
  },
];
// How long each scene stays, how long a change takes, and which months it covers (month 0 is June 2020).
const HOLD = [.35, 1, .9, 1, .9, 1, .5], CHANGE = .6, SPAN = [[0, 0], [0, 2], [12, 13], [15, 23], [24, 48], [49, 78], [78, 78]];
const starts = HOLD.map((_, i) => HOLD.slice(0, i).reduce((a, b) => a + b + CHANGE, 0)), LENGTH = starts.at(-1) + HOLD.at(-1);
function where(p) {
  const at = p * LENGTH, k = starts.findLastIndex(s => s <= at), over = at - starts[k] - HOLD[k], f = k < HOLD.length - 1 ? clamp(over / CHANGE) : 0;
  return {at, k, f, month: f ? mix(SPAN[k][1], SPAN[k + 1][0], f) : mix(...SPAN[k], clamp((at - starts[k]) / HOLD[k]))};
}
const during = (k, at) => clamp((at - starts[k] + CHANGE * .5) / (HOLD[k] * .85 + CHANGE * .5));
let pointer = null;
// On phones the pictures start right below the longest text.
const under = {start: 0, jobs: 0};
const measure = () => {
  const ends = layers.map(l => l.querySelector(".say").lastElementChild.getBoundingClientRect().bottom - l.getBoundingClientRect().top);
  under.start = ends[0] + 14; under.jobs = Math.max(...ends.slice(1)) + 34;
};
function career(canvas, {at, k, f}, T, still) {
  const [g, W, H] = fit(canvas), small = W <= 760, margin = Math.max(20, (W - 1248) / 2);
  const x = small ? 22 : W * .44 + 30, y = small ? Math.max(H * .44, under.jobs) : H * .1, w = (small ? W - 22 : W - margin) - x, h = small ? H - y - 14 : H * .8;
  const cell = Math.min(w / 24, h / 20);
  const A = {W, H, small, x, y, w, h, cx: x + w / 2, cy: y + h / 2, u: Math.min(w / 16, h / 7), cell, gx: x + (w - cell * 24) / (small ? 2 : 1), gy: y + (h - cell * 20) / 2};
  const edge = f ? W * (1 - ease(f)) : W + 1, a = {}, b = {}, qa = still ? 1 : during(k, at), qb = f ? during(k + 1, at) : 0;
  // Labels that belong to a scene, behind the blocks.
  const label = (s, lx, ly, align = "left", c = INK) => { g.fillStyle = c; g.textAlign = align; g.fillText(s, lx, ly); };
  g.font = `600 ${small ? 13 : 16}px Archivo, sans-serif`;
  const show = 1 - clamp(f * 5);
  g.globalAlpha = still ? 1 : show * clamp((at - starts[k] + .1) * 6);
  if (k === 4) { g.fillStyle = "#fff"; g.fillRect(A.x + A.w * 39.5 / 60, A.y - 8, 2, A.h + 8); label("Now", A.x + A.w * 39.5 / 60, A.y - 16, "center", "#fff"); }
  if (k === 5) { const top = A.cy - Math.min(A.w * .3 / 10, A.h * .8 / 16) * 8 - 18; label("Before the merger", A.x, top); label(small ? "Orange’s platform" : "Orange Romania’s platform", A.x + A.w, top, "right"); }
  for (let i = 0; i < N; i++) {
    const d = bits[i];
    SCENES[k](a, i, d, T, qa, A);
    if (k === 0) {
      const dx = pointer ? a.x - pointer.x : 0, dy = pointer ? a.y - pointer.y : 0, r = Math.hypot(dx, dy) || 1, push = pointer ? Math.max(0, 1 - r / 150) ** 2 * 80 : 0;
      d.px += (dx / r * push - d.px) * .12; d.py += (dy / r * push - d.py) * .12;
      a.x += d.px; a.y += d.py;
    }
    if (f) {
      SCENES[k + 1](b, i, d, T, qb, A);
      const t = ease(clamp(f * 1.45 - d.wait)), lift = Math.sin(t * 3.14) * (d.y - .5) * H * .22;
      a.x = mix(a.x, b.x, t); a.y = mix(a.y, b.y, t) + lift; a.w = mix(a.w, b.w, t); a.h = mix(a.h, b.h, t); a.r = mix(a.r, b.r, t) + Math.sin(t * 3.14) * (d.x - .5) * 3; a.a = mix(a.a, b.a, t);
      if (a.x > edge) a.c = b.c;
    }
    if (a.a <= 0) continue;
    g.globalAlpha = a.a; g.fillStyle = a.c;
    if (Math.abs(a.r) > .001) { g.save(); g.translate(a.x, a.y); g.rotate(a.r); g.fillRect(-a.w / 2, -a.h / 2, a.w, a.h); g.restore(); }
    else g.fillRect(a.x - a.w / 2, a.y - a.h / 2, a.w, a.h);
  }
  if (k === 6) {
    g.globalAlpha = still ? 1 : clamp((at - starts[6] + .1) * 6);
    const gap = small ? 16 : 34, more = small ? 18 : 26, s = Math.min((A.w - gap) / 24, (A.h - gap - (small ? 34 : 56)) / 20);
    NAMES.forEach((n, i) => label(n, A.cx - s * 12 - gap / 2 + (i % 2) * (s * 12 + gap), A.cy - (s * 20 + gap + more) / 2 + (i > 1) * (s * 10 + gap + more) + s * 10 + (small ? 19 : 28)));
  }
  g.globalAlpha = 1;
  return 1 - edge / W;
}
const intro = $("top"), pin = $("pin"), layers = [...pin.querySelectorAll(".layer")], newCanvas = parent => parent.appendChild(Object.assign(document.createElement("canvas"), {ariaHidden: "true"}));
let introLoop, current = 0;
measure(); addEventListener("resize", measure); document.fonts.ready.then(measure);
if (calm) {
  // No pinning and no movement: each job gets its own still picture.
  const stills = layers.map(newCanvas);
  const drawStills = () => stills.forEach((c, k) => career(c, {at: starts[k], k, f: 0}, 4, true));
  addEventListener("resize", drawStills);
  document.fonts.ready.then(drawStills);
  drawStills();
} else {
  intro.classList.add("run");
  $("rail").hidden = false;
  const canvas = newCanvas(pin), scrub = $("scrub"), play = $("play"), MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const room = () => intro.offsetHeight - pin.offsetHeight;
  let shown = -1;
  introLoop = loop(pin, T => {
    const now = where(clamp((pin.offsetTop) / room())), edge = career(canvas, now, T);
    layers.forEach((l, i) => l.style.setProperty("--in", i <= now.k ? 1 : i === now.k + 1 ? Math.max(0, edge).toFixed(4) : 0));
    current = now.f > .5 ? now.k + 1 : now.k;
    layers.forEach((l, i) => { if (l.inert !== (i !== current)) l.inert = i !== current; });
    $("track").style.setProperty("--m", (now.month + (now.k > 0 ? 1 : 0)).toFixed(2));
    const month = Math.round(now.month);
    if (month !== shown) {
      shown = month;
      const m = month + 5;
      $("date").textContent = `${MONTHS[m % 12]} ${2020 + Math.floor(m / 12)}`;
      scrub.value = month;
    }
    const place = layers[current].querySelector("h2")?.textContent;
    scrub.ariaValueText = place ? `${$("date").textContent}, ${place}` : $("date").textContent;
  });
  introLoop.redraw();
  // Links to "Career" land on the first job.
  const goTo = at => scrollTo({top: intro.offsetTop + at / LENGTH * room(), behavior: "instant"});
  const anchor = Object.assign(document.createElement("span"), {className: "anchor"});
  layers[1].removeAttribute("id"); anchor.id = "career"; intro.append(anchor);
  const placeAnchor = () => { anchor.style.top = `${(starts[1] + .15) / LENGTH * room()}px`; };
  placeAnchor(); addEventListener("resize", placeAnchor);
  let run = 0;
  const stop = () => { cancelAnimationFrame(run); run = 0; play.textContent = "Play"; };
  scrub.oninput = () => {
    stop();
    const m = +scrub.value, k = Math.max(1, SPAN.findLastIndex((s, i) => i < 6 && s[0] <= m)), [from, to] = SPAN[k];
    shown = -1;
    goTo(m <= to ? starts[k] + (m - from) / (to - from) * HOLD[k] : starts[k] + HOLD[k] + (m - to) / (SPAN[k + 1][0] - to) * CHANGE);
  };
  play.onclick = () => {
    if (run) return stop();
    const here = pin.offsetTop / room() * LENGTH, from = here > LENGTH - .3 ? 0 : here, began = performance.now();
    play.textContent = "Stop";
    const tick = now => { const at = Math.min(LENGTH, from + Math.max(0, now - began) / 2400); goTo(at); if (at < LENGTH) run = requestAnimationFrame(tick); else stop(); };
    run = requestAnimationFrame(tick);
  };
  for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, ev => { if (run && !(e === "keydown" && ev.target === play)) stop(); }, {passive: true});
  if (matchMedia("(hover:hover)").matches) {
    pin.onpointermove = e => { const r = pin.getBoundingClientRect(); pointer = {x: e.clientX - r.left, y: e.clientY - r.top}; };
    pin.onpointerleave = () => { pointer = null; };
  }
  // The headline arrives messy and settles once.
  const h1 = $("h1"), said = h1.textContent.replace(/\s+/g, " ").trim();
  for (const line of h1.children) {
    line.ariaHidden = "true";
    line.replaceChildren(...line.textContent.split("").map((ch, i) => {
      if (ch === " ") return " ";
      const el = Object.assign(document.createElement("i"), {textContent: ch});
      el.style.cssText = `--w:${75 + Math.floor(rnd() * 50)}%;--g:${400 + Math.floor(rnd() * 4) * 100};--y:${(rnd() - .5) * .34}em;--r:${(rnd() - .5) * 16}deg;transition-delay:${i * 35}ms`;
      return el;
    }));
  }
  h1.append(Object.assign(document.createElement("span"), {className: "vh", textContent: said}));
  h1.classList.add("jumbled");
  document.fonts.ready.then(() => setTimeout(() => h1.classList.remove("jumbled"), 650));
}

// Projects: recordings play only while they can be seen.
const panels = [...document.querySelectorAll(".panel")].map((el, i) => ({el, video: el.querySelector("video"), btn: el.querySelector(".film-btn"), film: el.querySelector(".film"), demo: el.querySelector(".try-it"), seen: false, stopped: calm}));
function playFilm(p) {
  const go = p.seen && !p.stopped && !p.film.hidden;
  if (go && p.video.paused) p.video.play().catch(() => {}); else if (!go && !p.video.paused) p.video.pause();
}
for (const p of panels) {
  p.btn.hidden = false;
  const name = p.el.querySelector("h3").textContent, label = () => { p.btn.textContent = p.stopped ? "Play" : "Pause"; p.btn.ariaLabel = `${p.btn.textContent} the ${name} recording`; };
  p.label = label; label();
  p.btn.onclick = () => { p.stopped = !p.stopped; label(); playFilm(p); };
  const swap = p.el.querySelector(".switch");
  if (!swap) continue;
  swap.hidden = false; p.demo.hidden = true;
  swap.onclick = e => {
    const to = e.target.dataset.show;
    if (!to) return;
    p.film.hidden = to === "try"; p.demo.hidden = to !== "try";
    swap.querySelectorAll("button").forEach(b => { b.ariaPressed = String(b.dataset.show === to); });
    playFilm(p);
  };
}
// One pass per frame: the bar colour, how far each panel is covered by the next, and which recording is in view.
const toneOf = el => { const c = getComputedStyle(el); return [c.backgroundColor, c.color]; };
const tones = [...calm ? layers.map(l => [l, () => toneOf(l)]) : [[intro, () => toneOf(layers[current])]],
  [$("projects"), () => [GOLD, INK]], ...panels.map(p => [p.el, () => [getComputedStyle(p.el).backgroundColor, PAPER]]),
  [$("work"), () => [INK, PAPER]], [document.querySelector(".me"), () => [BRONZE, PAPER]], [$("contact"), () => [INK, PAPER]]];
let frame = 0;
function look() {
  frame = 0;
  introLoop?.redraw();
  const line = 51, bar = $("bar");
  let tone;
  for (const [el, get] of tones) if (el.getBoundingClientRect().top <= line) tone = get;
  if (tone) [bar.style.backgroundColor, bar.style.color] = tone();
  panels.forEach((p, i) => {
    const next = (panels[i + 1]?.el || $("work")).getBoundingClientRect().top, box = p.el.getBoundingClientRect();
    const covered = clamp(1 - (next - line) / (innerHeight - line));
    p.el.style.setProperty("--under", (i < panels.length - 1 ? covered : 0).toFixed(3));
    p.seen = box.top < innerHeight * .6 && next > innerHeight * .4;
    playFilm(p);
  });
}
const queue = () => { if (!frame) frame = requestAnimationFrame(look); };
addEventListener("scroll", queue, {passive: true});
addEventListener("resize", queue);
addEventListener("load", queue);
queue();

// Work: rows arrive in every shape, and only the ones that pass become gold. A drawing of the steps, not real numbers.
const flow = $("flow");
const parts = Array.from({length: 90}, (_, i) => ({at: i / 90, lane: Math.floor(rnd() * 9), w: .5 + rnd() * 1.3, h: .5 + rnd() * 1.1, turn: (rnd() - .5) * 2.4, y: rnd() - .5, bad: rnd() < .16, fall: 0}));
const flowLoop = loop(flow, time => {
  const [g, w, h] = fit(flow), left = Math.max(20, (w - 1248) / 2), step = (w - 2 * left) / 5, gate = n => left + n * step;
  const unit = clamp(w / 130, 6, 12), mid = h * .42;
  for (const p of parts) {
    const t = (p.at + time * .035) % 1, x = -40 + t * (w + 80);
    const shape = ease(ramp(x, gate(1) + step * .1, gate(1) + step * .6)), gold = x > gate(4) + step * .35;
    const lane = (p.lane - 4) * unit * 1.55, gather = ease(ramp(x, gate(0) - step * .2, gate(0) + step * .7));
    let y = mid + (p.y * h * .78) * (1 - gather) + (lane + p.y * unit * 2) * gather * (1 - shape) + lane * shape, turn = p.turn * (1 - shape), alpha = 1, px = x;
    if (p.bad) {
      // Rows that fail validation drop out onto the error line.
      const f = ramp(x, gate(2) + step * .3, gate(2) + step * .85);
      if (f) { y += (h - unit * 1.2 - y) * f * f; turn = f * 1.2; px = x - Math.max(0, x - gate(3)) ; alpha = 1 - ramp(x, gate(3) + step * .5, gate(4)); }
    }
    g.save();
    g.translate(px, y); g.rotate(turn);
    g.globalAlpha = alpha;
    g.fillStyle = gold ? GOLD : shape > .5 && !(p.bad && x > gate(2) + step * .3) ? SILVER : "#c9793f";
    const pw = unit * (2.2 + (p.w - 1) * 1.6 * (1 - shape)), ph = unit * (.95 + (p.h - 1) * .9 * (1 - shape));
    g.fillRect(-pw / 2, -ph / 2, pw, ph);
    g.restore();
  }
  g.globalAlpha = 1;
  g.fillStyle = PAPER;
  for (let n = 0; n < 5; n++) g.fillRect(Math.round(gate(n)), 0, 2, h);
});
if (calm) { addEventListener("resize", flowLoop.redraw); flowLoop.clock = 9; flowLoop.redraw(); }

// One button stops everything that moves by itself.
const motion = $("motion");
if (!calm) {
  motion.hidden = false;
  motion.onclick = () => {
    paused = !paused;
    motion.ariaPressed = String(paused);
    motion.firstElementChild.textContent = paused ? "Play motion" : "Pause motion";
    panels.forEach(p => { p.stopped = paused; p.label(); playFilm(p); });
    loops.forEach(l => l.wake());
  };
}

// The record: starts messy, cleans itself once, then only when asked.
const rows = [...document.querySelectorAll("#record tbody tr")], mess = $("mess");
let timer;
function clean(wait) {
  clearInterval(timer);
  let i = 0;
  const step = () => {
    if (i < rows.length) return rows[i++].classList.remove("raw");
    clearInterval(timer);
    mess.textContent = "Mess it up again";
  };
  if (calm) return rows.forEach(r => r.classList.remove("raw")), void (mess.textContent = "Mess it up again");
  timer = setTimeout(() => { step(); timer = setInterval(step, 260); }, wait);
}
function dirty() {
  clearInterval(timer);
  rows.forEach(r => r.classList.add("raw"));
  mess.textContent = "Clean it";
}
mess.hidden = false;
mess.onclick = () => rows.some(r => r.classList.contains("raw")) ? clean(0) : dirty();
if (!calm) {
  dirty();
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); clean(700); } }, {threshold: .5}).observe($("record"));
}

// Clean Import: the same date rules as the app.
const out = (el, head, text) => el.replaceChildren(Object.assign(document.createElement("b"), {textContent: head}), text);
const real = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return y > 0 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
function readDate() {
  const v = $("datein").value.trim(), box = $("dateout");
  let y, m, d, a, b;
  if (!v) return out(box, "Left empty", "There is nothing to read.");
  if ((a = v.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/))) [y, m, d] = a.slice(1).map(Number);
  else if ((a = v.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/))) {
    [a, b, y] = a.slice(1).map(Number);
    if (a <= 12 && b <= 12 && a !== b) return out(box, "Left empty", "Could be day/month or month/day, so it doesn’t guess.");
    [d, m] = a > 12 || a === b ? [a, b] : [b, a];
  } else return out(box, "Left empty", "This small copy reads dates written in numbers.");
  if (!real(y, m, d)) return out(box, "Left empty", "Not a real calendar date.");
  out(box, `${y}-${String(m).padStart(2, 0)}-${String(d).padStart(2, 0)}`, "Same format for every row.");
}
$("datein").oninput = readDate;
$("d-date").onclick = e => { if (e.target.dataset.d) { $("datein").value = e.target.dataset.d; readDate(); } };

// Support Assistant: the same priority rule as the app.
$("d-prio").onchange = e => {
  const f = e.currentTarget, who = +f.who.value;
  let can = +f.can.value;
  const raised = who === 0 && can === 2;
  if (raised) can = 1;
  const p = who + can + 1;
  out($("prioout"), "P" + p, raised ? "Raised, because customers are affected" : ["Drop everything", "High priority", "Normal priority", "Low priority", "Can wait"][p - 1]);
};

// Aer Iași: loading twice doubles the raw rows and changes nothing else.
let loads = 1;
$("replay").onclick = () => {
  loads = loads === 1 ? 2 : 1;
  $("raw").textContent = (37870 * loads).toLocaleString("en-US");
  $("replay").textContent = loads === 2 ? "Start over" : "Load the same file again";
  $("replayout").textContent = loads === 2 ? "Loaded twice. Raw rows doubled, clean rows stayed the same." : "Loaded once.";
};
for (const f of document.forms) f.onsubmit = e => e.preventDefault();
