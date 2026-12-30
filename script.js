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

// Story. One line writes my name, then draws every stop on the way.
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t;
// Drawings use M, L and C as in SVG, plus "O cx cy r" for a full circle that starts and ends at its lowest point.
function trace(d) {
  const out = [];
  let x = 0, y = 0;
  for (const [, c, nums] of d.matchAll(/([MLCO])([^MLCO]*)/g)) {
    const n = nums.trim().split(/[\s,]+/).map(Number);
    if (c === "O") { for (let i = 0; i <= 28; i++) { const a = Math.PI / 2 - i / 28 * 2 * Math.PI; out.push([n[0] + Math.cos(a) * n[2], n[1] + Math.sin(a) * n[2]]); } [x, y] = out.at(-1); continue; }
    for (let i = 0; i < n.length; i += c === "C" ? 6 : 2) {
      if (c === "C") for (let s = 1; s <= 20; s++) {
        const t = s / 20, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        out.push([k[0] * x + k[1] * n[i] + k[2] * n[i + 2] + k[3] * n[i + 4], k[0] * y + k[1] * n[i + 1] + k[2] * n[i + 3] + k[3] * n[i + 5]]);
      } else out.push([n[i], n[i + 1]]);
      [x, y] = out.at(-1);
    }
  }
  return out;
}
const knot = Array.from({length: 420}, (_, i) => { const t = i / 419; return [20 + 22 * t + 16 * Math.sin(t * 47 - 1) * (1 - t * .7), 35 + (22 * Math.cos(t * 38 + .6) + 5 * Math.sin(t * 71)) * (1 - t * t)]; });
const tidy = "C50,35 60,35 62,30 C64,22 64,12 72,12 " + [0, 1, 2, 3, 4, 5].map(r => { const y = 12 + r * 8, x = r % 2 ? 72 : 124, o = r % 2 ? 66 : 130; return `L${x},${y} C${o},${y} ${o},${y + 8} ${x},${y + 8}`; }).join(" ") + " L134,60";
// w and h are the size of the drawing. extra holds strokes that appear once the line is past the given point.
const ART = [
  {w: 196, h: 92, line: trace("M43,26 C36,4 4,10 4,48 C4,86 34,88 47,63 C47,46 62,37 74,47 C62,37 47,46 47,63 C47,81 66,83 74,62 L77,46 C74,60 71,79 82,78 C96,76 110,34 110,16 C110,3 100,4 98,20 C96,40 95,79 109,78 C119,77 125,60 129,46 C126,60 122,79 133,78 C141,77 146,60 149,46 L146,78 C148,60 155,45 164,45 C174,45 169,64 169,70 C169,80 180,80 196,72"),
    extra: [[.5, trace("M54,20 C56,31 71,31 73,20")], [.84, trace("O131,31 1.6")]]},
  {w: 122, h: 64, line: trace("M0,58 L30,58 O30,51 7 L66,58 O66,51 7 L78,58 C83,58 83,54 83,50 C83,42 77,41 67,40 C61,31 56,26 48,26 L36,26 C27,26 23,34 19,40 C12,41 11,50 15,52 L83,50 C83,56 84,58 88,58 L122,58"),
    extra: [[.72, trace("M29,39 L33,31 L45,31 L45,39 L29,39")], [.84, trace("M89,42 C92,45 92,49 90,52")], [.88, trace("M96,37 C101,43 101,49 98,54")], [.92, trace("M103,32 C110,41 110,48 106,54")], [.76, trace("M49,39 L49,31 C54,31 58,36 60,39 L49,39")]]},
  {w: 120, h: 64, line: trace("M0,60 L10,60 L10,6 L110,6 L110,60 L10,60 L10,52 L34,52 C38,52 38,44 34,44 L20,44 C16,44 16,36 20,36 L34,36 C38,36 38,28 34,28 L10,28 L10,18 L110,18 L44,18 L44,60 L52,60 L52,46 L60,46 L60,60 L66,60 L66,36 L74,36 L74,60 L80,60 L80,42 L88,42 L88,60 L94,60 L94,27 L102,27 L102,60 L120,60"),
    extra: [[.3, trace("O16,13.4 1.4")], [.32, trace("O22,13.4 1.4")], [.34, trace("O28,13.4 1.4")]]},
  {w: 134, h: 70, line: [...trace(`M0,60 C5,60 3,50 ${knot[0].join(",")}`), ...knot, ...trace("M" + knot.at(-1).join(",") + tidy).slice(1)], extra: []},
  {w: 158, h: 74, line: trace("M0,62 L6,62 C1,50 8,36 18,36 L40,36 C50,36 57,50 52,62 C49,67 44,62 40,56 L18,56 C14,62 9,67 6,62 C2,50 8,36 18,36 L28,31 C15,16 18,2 28,2 C38,2 41,16 28,31 C42,36 54,36 62,32 L65,24 L65,8 C65,5 66,4 69,4 L108,4 C111,4 112,5 112,8 L112,20 C112,23 111,24 108,24 L73,24 L62,32 C62,40 68,38 74,38 L116,38 L116,66 L74,66 L74,38 L74,47 L116,47 L116,56 L74,56 L74,66 L95,66 L95,38 L116,38 L116,58 L126,58 L126,64 C126,68 133,68 133,64 L133,52 C133,48 126,48 126,52 L126,44 C126,24 154,24 154,44 L154,52 C154,48 147,48 147,52 L147,64 C147,68 154,68 154,64 L154,52 L154,74"),
    extra: [[.24, trace("M14,46 L24,46 L19,46 L19,41 L19,51")], [.26, trace("O39,49 2.6")], [.28, trace("O45,45 2.6")], [.36, trace("O28,18 4")], [.52, trace("M73,11 L104,11")], [.54, trace("M73,17 L94,17")]]},
];
const LOOK = [["#6f4120", PAPER, GOLD], ["#8a4f28", PAPER, GOLD], [SILVER, INK, "#a83c1a"], ["#e6ebee", INK, "#a83c1a"], [GOLD, INK, PAPER]];
const blend = (a, b, t) => { const p = s => s === PAPER ? [255, 255, 255] : [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], t))).join()})`; };
// Points every 4 pixels, so speed is even and the line can bend.
function even(points) {
  const out = [points[0]];
  let [px, py] = points[0], left = 4;
  for (let [x, y] of points.slice(1)) {
    let d = Math.hypot(x - px, y - py);
    while (d >= left) { px += (x - px) * left / d; py += (y - py) * left / d; out.push([px, py]); d = Math.hypot(x - px, y - py); left = 4; }
    left -= d; px = x; py = y;
  }
  return out;
}
const place = (k, x, y, w, h) => { const a = ART[k], s = Math.min(w / a.w, h / a.h), ox = x + (k ? (w - a.w * s) / 2 : 0), oy = y + (h - a.h * s) / 2; return p => [ox + p[0] * s, oy + p[1] * s]; };
function stroke(g, pts, from, to) {
  if (to - from < 1) return;
  g.beginPath(); g.moveTo(...pts[from]);
  for (let i = from + 1; i <= to; i++) g.lineTo(...pts[i]);
  g.stroke();
}
const intro = $("top"), pin = $("pin"), strip = $("strip"), stops = [...strip.querySelectorAll(".stop")], pics = stops.map(s => s.querySelector(".pic"));
const newCanvas = parent => parent.appendChild(Object.assign(document.createElement("canvas"), {ariaHidden: "true"}));
$("name").className = "vh";
let introLoop;
if (calm) {
  // No pinning and no movement: every stop gets its finished drawing.
  const stills = pics.map(newCanvas);
  const drawStills = () => stills.forEach((c, k) => {
    const [g, w, h] = fit(c), to = place(k, 6, 6, w - 12, h - 12), base = clamp(w / 130, 3, 5);
    g.strokeStyle = LOOK[k][1]; g.lineWidth = k ? base : base * 2; g.lineCap = g.lineJoin = "round";
    for (const line of [ART[k].line, ...ART[k].extra.map(e => e[1])]) stroke(g, line.map(to), 0, line.length - 1);
  });
  addEventListener("resize", drawStills);
  drawStills();
} else {
  intro.classList.add("run");
  const canvas = newCanvas(pin), chapters = $("chapters"), tabs = [...chapters.children];
  chapters.hidden = false;
  pin.append(chapters);
  // The scroll rests at every stop (REST) and takes one step to reach the next.
  const REST = [.12, .75, .75, .75, .8], starts = REST.map((_, i) => REST.slice(0, i).reduce((a, b) => a + b + 1, 0)), LENGTH = starts.at(-1) + REST.at(-1), EARLY = .4;
  const room = () => intro.offsetHeight - pin.offsetHeight;
  let W, H, path, spans, extras, base;
  function lay() {
    W = pin.clientWidth; H = pin.clientHeight;
    base = clamp(W / 300, 3.2, 5);
    const floor = H - chapters.offsetHeight - 14, origin = strip.getBoundingClientRect(), r = clamp(W * .12, 40, 150);
    path = []; spans = []; extras = [];
    ART.forEach((art, k) => {
      const b = pics[k].getBoundingClientRect(), to = place(k, b.left - origin.left, b.top - origin.top, b.width, b.height), pts = art.line.map(to);
      if (k) {
        // From the last drawing, under the words, up to the next one.
        const [x0, y0] = path.at(-1), [x1, y1] = pts[0], q = Math.min(r, (x1 - x0) / 4), words = stops[k].querySelector("h2").getBoundingClientRect().left - origin.left, o = W > 760 ? Math.min(q, Math.max(16, (words - x0) / 2)) : q;
        path.push(...even([[x0, y0], ...trace(`M${x0},${y0} C${x0 + o},${y0} ${x0 + o * .8},${floor} ${x0 + o * 2},${floor} L${x1 - q * 2},${floor} C${x1 - q * .8},${floor} ${x1 - q},${y1} ${x1},${y1}`).slice(1)]).slice(1));
      }
      const from = path.length;
      path.push(...even(pts));
      spans.push([from, path.length - 1]);
      for (const [at, line] of art.extra) extras.push({k, at: mix(from, path.length - 1, at), pts: even(line.map(to))});
    });
    const [x, y] = path.at(-1);
    path.push(...even([[x, y], [x, H + 40]]).slice(1));
  }
  let mouse = null, current = -1;
  function draw(T) {
    const p = clamp(pin.offsetTop / room()), at = p * LENGTH, k = starts.findLastIndex(s => s <= at), rest = at - starts[k], f = k < 4 ? clamp(rest - REST[k]) : 0;
    const [g] = fit(canvas), cam = (k + f * f * (3 - 2 * f)) * W;
    // How much of the line is drawn. My name writes itself when the page opens.
    const [a, b] = spans[k], next = spans[k + 1];
    let end = k ? mix(mix(a, b, EARLY), b, clamp(rest / (REST[k] * .7))) : b * clamp((T - .3) / 2.6);
    if (f) end = Math.max(k ? 0 : end, mix(k ? b : end, mix(next[0], next[1], EARLY), f));
    if (k === 4) end = mix(end, path.length - 1, ramp(rest, REST[4] * .75, REST[4]));
    end = Math.min(path.length - 1, Math.floor(end));
    const to = LOOK[Math.min(4, k + 1)], ink = f > .36 ? to[1] : LOOK[k][1], spot = blend(LOOK[k][2], to[2], f);
    pin.style.backgroundColor = blend(LOOK[k][0], to[0], f); pin.style.color = ink;
    strip.style.transform = `translateX(${-cam}px)`;
    const now = f > .5 ? k + 1 : k;
    if (now !== current) { current = now; tabs.forEach((t, i) => i === now ? t.setAttribute("aria-current", "step") : t.removeAttribute("aria-current")); }
    // The line hangs a little loose, and moves out of the pointer's way.
    const bend = ([x, y]) => {
      x -= cam; y += Math.sin(T * 1.4 + (x + cam) * .011) * 1.8;
      if (mouse) { const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy) || 1; if (d < 110) { const push = (1 - d / 110) ** 2 * 34; x += dx / d * push; y += dy / d * push; } }
      return [x, y];
    };
    const seen = i => path[i][0] > cam - 60 && path[i][0] < cam + W + 60;
    g.strokeStyle = ink; g.fillStyle = spot; g.lineCap = g.lineJoin = "round";
    const thick = i => base * (1 + 1.5 * clamp(1 - (i - spans[0][1]) / 90));
    for (let i = 0; i < end;) {
      if (!seen(i)) { i++; continue; }
      const wide = thick(i), bit = [bend(path[i])];
      while (i < end && seen(i) && (thick(i) === wide || bit.length < 5)) bit.push(bend(path[++i]));
      g.lineWidth = wide; stroke(g, bit, 0, bit.length - 1);
      if (!seen(i)) i++;
    }
    for (const e of extras) {
      const n = Math.floor(clamp((end - e.at) / 30) * (e.pts.length - 1));
      if (n < 1 || Math.abs(e.k * W - cam) > W) continue;
      g.lineWidth = e.k ? base : base * 2.5; stroke(g, e.pts.map(bend), 0, n);
    }
    const dot = (i, r) => { const [x, y] = bend(path[i]); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (let i = spans[0][1] + 40 + Math.floor(T * 22) % 60; i < end - 8; i += 60) if (seen(i)) dot(i, base * 1.15);
    if (end > 0) dot(end, base * 2.3);
  }
  lay();
  introLoop = loop(pin, draw);
  introLoop.redraw();
  addEventListener("resize", () => { lay(); introLoop.redraw(); });
  document.fonts.ready.then(() => { lay(); introLoop.redraw(); });
  tabs.forEach((t, i) => { t.onclick = () => scrollTo({top: intro.offsetTop + (i ? (starts[i] + REST[i] * .72) / LENGTH * room() : 0)}); });
  if (matchMedia("(hover:hover)").matches) {
    pin.onpointermove = e => { const r = pin.getBoundingClientRect(); mouse = {x: e.clientX - r.left, y: e.clientY - r.top}; };
    pin.onpointerleave = () => { mouse = null; };
  }
}

// Projects: recordings play only while they can be seen.
const panels = [...document.querySelectorAll(".panel")].map((el, i) => ({el, video: el.querySelector("video"), btn: el.querySelector(".film-btn"), film: el.querySelector(".film"), demo: el.querySelector(".try-it"), seen: false, stopped: calm}));
let hush = () => {};
function playFilm(p) {
  if (p.el.classList.contains("head") && (!p.seen || p.demo.hidden)) hush();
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
const tones = [...calm ? stops.map(s => [s, () => toneOf(s)]) : [[intro, () => [pin.style.backgroundColor, pin.style.color]]],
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

// Headroom: the app's own sounds and filters (peaks at the same 10 points, Q 1.41), played over a beat made here.
{
  const HZ = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000], sliders = [...document.querySelectorAll(".bands input")], sounds = [...document.querySelectorAll(".sounds button")], beat = $("beat");
  let audio, bands, source;
  const set = () => sliders.forEach((s, i) => { s.ariaValueText = `${s.value} decibels`; bands?.[i].gain.setTargetAtTime(+s.value, audio.currentTime, .03); });
  const loopOf = rate => {
    // Two bars at 100 beats a minute: kick, bass, soft chords and hats, so every band has something to do.
    const step = .15, data = new Float32Array(Math.round(rate * step * 32)), add = (at, long, f) => { const a = Math.round(at * step * rate); for (let i = 0; i < long * rate; i++) data[(a + i) % data.length] += f(i / rate); }, tau = 2 * Math.PI;
    for (const at of [0, 6, 10, 16, 22, 26]) add(at, .35, t => .55 * Math.sin(tau * (48 * t + 5 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 9));
    for (const at of [4, 12, 20, 28]) add(at, .2, t => .22 * (Math.random() * 2 - 1) * Math.exp(-t * 22));
    for (let at = 0; at < 32; at += 2) add(at, .06, t => .09 * (Math.random() * 2 - 1) * Math.exp(-t * 70));
    [[0, 55], [3, 55], [8, 65.4], [11, 65.4], [16, 49], [19, 49], [24, 58.3], [27, 58.3]].forEach(([at, f]) => add(at, .4, t => .2 * (Math.sin(tau * f * t) + .5 * Math.sin(tau * 2 * f * t)) * Math.min(1, t * 90) * Math.exp(-t * 5)));
    [[0, [220, 261.6, 329.6]], [8, [261.6, 329.6, 392]], [16, [196, 246.9, 293.7]], [24, [233.1, 293.7, 349.2]]].forEach(([at, notes]) => notes.forEach(f => add(at, 1.15, t => .05 * (Math.sin(tau * f * t) + .4 * Math.sin(tau * 3 * f * t) + .2 * Math.sin(tau * 5 * f * t)) * Math.min(1, t * 60) * Math.exp(-t * 2.4))));
    return data;
  };
  hush = () => { if (!source) return; source.stop(); source = null; beat.textContent = "Play a beat"; };
  beat.onclick = () => {
    if (source) return hush();
    if (!audio) {
      audio = new AudioContext();
      const quiet = new GainNode(audio, {gain: .4}), guard = new DynamicsCompressorNode(audio, {threshold: -4, ratio: 12});
      bands = HZ.map((frequency, i) => new BiquadFilterNode(audio, {type: "peaking", frequency, Q: 1.41, gain: +sliders[i].value}));
      [quiet, ...bands, guard, audio.destination].reduce((a, b) => a.connect(b));
      audio.start = quiet;
      audio.beat = audio.createBuffer(1, Math.round(audio.sampleRate * .15 * 32), audio.sampleRate);
      audio.beat.copyToChannel(loopOf(audio.sampleRate), 0);
    }
    audio.resume();
    source = new AudioBufferSourceNode(audio, {buffer: audio.beat, loop: true});
    source.connect(audio.start); source.start();
    beat.textContent = "Stop";
  };
  const press = on => sounds.forEach(b => { b.ariaPressed = String(b === on); });
  sounds.forEach(b => { b.onclick = () => { b.dataset.g.split(",").forEach((v, i) => { sliders[i].value = v; }); press(b); set(); }; });
  sliders.forEach(s => { s.oninput = () => { press(null); set(); }; });
  set();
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
