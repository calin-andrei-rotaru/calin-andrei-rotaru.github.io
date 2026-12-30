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

// Intro. Every speck is one real value: a station, a weekday and an hour (see dust.js).
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const specks = DUST.flatMap((station, s) => station.map((v, i) => ({
  s, day: Math.floor(i / 24), hour: i % 24, v: v / 10,
  x: rnd(), y: rnd(), vx: .006 + rnd() * .02, sway: rnd() * 6.28, spin: rnd() * 6.28, wait: rnd() * .45, off: rnd() - .5, px: 0, py: 0,
})));
const shade = v => { const t = clamp((v - 7) / 38) ** .75, m = (a, b) => Math.round(a + (b - a) * t); return `rgb(${m(168, 23)},${m(181, 33)},${m(191, 46)})`; };
let pointer = null;
function dust(canvas, p, time) {
  const [g, w, h] = fit(canvas), small = w <= 760, margin = Math.max(20, (w - 1248) / 2);
  const toGrid = ramp(p, .1, .46), toChart = ramp(p, .6, .88);
  const area = small ? {x: 44, y: h * .42, w: w - 64, h: h * .5} : {x: w * .43 + 40, y: h * .1, w: w - margin - w * .43 - 40, h: h * .78};
  // Grid: three blocks of seven days by 24 hours.
  const space = 1.1, cell = Math.min(area.w / 24, area.h / (21 + 2 * space)), gx = area.x + (area.w - cell * 24) / 2 * (small ? 1 : 2), gy = area.y + (area.h - cell * (21 + 2 * space)) / 2;
  // Chart: hour across, dust up.
  const col = area.w / 24, cy = v => area.y + area.h * (1 - v / 58);
  const wipeB = h * (1 - ease(ramp(p, .14, .4))), wipeC = h * (1 - ease(ramp(p, .62, .82)));
  g.font = `600 ${small ? 12 : 14}px Archivo, sans-serif`;
  const text = (s, x, y, a, align = "left") => { g.globalAlpha = a; g.fillStyle = INK; g.textAlign = align; g.fillText(s, x, y); };
  const showGrid = ramp(p, .42, .48) * (1 - ramp(p, .58, .64)), showChart = ramp(p, .84, .93);
  if (showGrid) for (let s = 0; s < 3; s++) {
    const top = gy + s * (7 + space) * cell;
    text("Mon", gx - 8, top + cell * .5 + 4, showGrid, "right");
    text("Sun", gx - 8, top + cell * 6.5 + 4, showGrid, "right");
    if (s === 2) for (const t of [0, 6, 12, 18]) text(`${String(t).padStart(2, 0)}:00`, gx + t * cell, top + 7 * cell + 20, showGrid);
  }
  if (showChart) {
    g.lineWidth = 1;
    for (const v of [0, 20, 40]) {
      g.globalAlpha = showChart * .35; g.fillStyle = INK; g.fillRect(area.x, Math.round(cy(v)), area.w, 1);
      text(v, area.x - 8, cy(v) + 5, showChart, "right");
    }
    text("µg/m³", area.x - 8, cy(58) + 5, showChart, small ? "left" : "right");
    for (const t of [0, 6, 12, 18]) text(`${String(t).padStart(2, 0)}:00`, area.x + t * col, cy(0) + 22, showChart);
  }
  for (const d of specks) {
    // Loose dust, drifting. On wide screens it keeps away from the text.
    const drift = (d.x + time * d.vx) % 1.08 - .04;
    let x = (small ? drift : .34 + drift * .7) * w, y = ((small ? .58 + d.y * .42 : d.y) + Math.sin(time * .35 + d.sway) * .018) * h;
    if (!small && d.day === 0) x = drift * w * .4, y = (d.y < .5 ? d.y * .16 : .92 + d.y * .08) * h;
    let size = 2 + d.v * (small ? .16 : .26), turn = d.spin + time * d.vx * 12;
    if (pointer && toGrid < 1) {
      const dx = x - pointer.x, dy = y - pointer.y, r = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - r / 150) ** 2 * 70;
      d.px += (dx / r * push - d.px) * .12; d.py += (dy / r * push - d.py) * .12;
    } else { d.px *= .9; d.py *= .9; }
    x += d.px * (1 - toGrid); y += d.py * (1 - toGrid);
    const a = ease(clamp(toGrid * 1.45 - d.wait)), b = ease(clamp(toChart * 1.45 - d.wait));
    if (a) {
      const tx = gx + (d.hour + .5) * cell, ty = gy + (d.day + .5 + d.s * (7 + space)) * cell;
      x += (tx - x) * a; y += (ty - y) * a; size += (cell * .9 - size) * a; turn *= 1 - a;
    }
    const peak = d.day === 6 && d.hour >= 18 && d.hour < 22;
    if (b) {
      const tx = area.x + (d.hour + .5 + d.off * .62) * col, end = clamp(col * .24, 4, 9) * (peak ? 1.5 : 1);
      x += (tx - x) * b; y += (cy(d.v) - y) * b; size += (end - size) * b;
    }
    if (y > wipeC) { g.fillStyle = INK; g.globalAlpha = peak ? 1 : 1 - .68 * b; }
    else if (y > wipeB) { g.fillStyle = shade(d.v); g.globalAlpha = 1; }
    else { g.fillStyle = d.v > 25 ? "#ffd9b0" : "#e0965a"; g.globalAlpha = .45 + .5 * clamp(d.v / 40); }
    if (turn) { g.save(); g.translate(x, y); g.rotate(turn); g.fillRect(-size / 2, -size / 2, size, size); g.restore(); }
    else g.fillRect(x - size / 2, y - size / 2, size, size);
  }
  if (showChart) {
    // The hourly average draws itself from left to right.
    const n = ramp(p, .84, .97) * 23;
    g.globalAlpha = 1; g.strokeStyle = BRONZE; g.lineWidth = small ? 3 : 4; g.lineJoin = "round"; g.beginPath();
    HOURLY.forEach((v, i) => {
      if (i > n + 1) return;
      const k = clamp(n - i + 1), prev = HOURLY[Math.max(0, i - 1)];
      g.lineTo(area.x + (i + .5 - (1 - k)) * col, cy(prev + (v - prev) * k));
    });
    g.stroke();
    text("Sunday evening", area.x + 17.6 * col, cy(small ? 47 : 44), showChart, "right");
    g.fillStyle = BRONZE; g.globalAlpha = showChart; g.fillText("Average of all days", area.x + 15.5 * col, cy(4) + 4);
  }
  g.globalAlpha = 1;
  return [1 - wipeB / h, 1 - wipeC / h];
}
const intro = $("top"), pin = $("pin"), newCanvas = parent => parent.appendChild(Object.assign(document.createElement("canvas"), {ariaHidden: "true"}));
let introLoop;
if (calm) {
  // No pinning and no movement: each layer gets its own still picture.
  const stills = [...pin.querySelectorAll(".layer")].map(layer => [newCanvas(layer), +layer.dataset.at]);
  const drawStills = () => stills.forEach(([c, p]) => dust(c, p, 4));
  addEventListener("resize", drawStills);
  document.fonts.ready.then(drawStills);
  drawStills();
} else {
  intro.classList.add("run");
  const canvas = newCanvas(pin);
  introLoop = loop(pin, time => {
    const box = intro.getBoundingClientRect(), p = clamp((50 - box.top) / (box.height - pin.offsetHeight));
    const [b, c] = dust(canvas, p, time);
    pin.style.setProperty("--b", b.toFixed(4));
    pin.style.setProperty("--c", c.toFixed(4));
    const now = c > .5 ? 2 : b > .5 ? 1 : 0;
    [...pin.querySelectorAll(".layer")].forEach((l, i) => { l.inert = i !== now; });
  });
  introLoop.redraw();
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
const tones = [...calm ? [...pin.children].map((l, i) => [l, () => [[BRONZE, PAPER], [SILVER, INK], [GOLD, INK]][i]]) : [[intro, () => { const c = +pin.style.getPropertyValue("--c") > .995, b = +pin.style.getPropertyValue("--b") > .995; return c ? [GOLD, INK] : b ? [SILVER, INK] : [BRONZE, PAPER]; }]],
  [$("projects"), () => [GOLD, INK]], ...panels.map(p => [p.el, () => [getComputedStyle(p.el).backgroundColor, PAPER]]),
  [$("timelapse"), () => [SILVER, INK]], [$("work"), () => [INK, PAPER]], [document.querySelector(".me"), () => [BRONZE, PAPER]], [$("contact"), () => [INK, PAPER]]];
let frame = 0;
function look() {
  frame = 0;
  introLoop?.redraw();
  const line = 51, bar = $("bar");
  let tone;
  for (const [el, get] of tones) if (el.getBoundingClientRect().top <= line) tone = get;
  if (tone) [bar.style.backgroundColor, bar.style.color] = tone();
  panels.forEach((p, i) => {
    const next = (panels[i + 1]?.el || $("timelapse")).getBoundingClientRect().top, box = p.el.getBoundingClientRect();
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

// Timelapse. Month 0 is June 2020, the last one is December 2026.
const LAST = 78, MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const STORY = [
  [0, "Trainee, OSRAM Continental", "Car lighting that adapts to the road, with LiDAR and cars that talk to each other."],
  [3, "Between traineeships", "Next stop: Centric."],
  [12, "Trainee, Centric", "Writing and running automated tests."],
  [14, "Between traineeships", "Next stop: Counsel Group Frankfurt."],
  [15, "Intern, Counsel Group Frankfurt", "Supporting applications, hunting bugs and helping with database queries."],
  [18, "Junior low-code developer, Counsel Group Frankfurt", "Web apps for TÜV SÜD and FELB."],
  [24, "Application engineer, Counsel Group Frankfurt", "Watching over scheduled data loads and improving apps for car makers, including BMW."],
  [49, "Software engineer, Orange Services", "Moving telecom services between systems, building import pipelines and writing Python tools."],
];
const TOOLS = [[12, "Selenium"], [15, "SQL"], [18, "JavaScript"], [18, "OutSystems"], [24, "Oracle Database"], [24, "Oracle APEX"], [24, "Informatica PowerCenter"],
  [49, "PL/SQL"], [49, "Python"], [49, "REST APIs"], [49, "SNMP"], [49, "LDAP"], [78, "FastAPI"], [78, "Local AI models"]];
const section = $("timelapse"), chart = $("chart"), scrub = $("scrub"), play = $("play"), toolList = $("tools");
const chips = TOOLS.map(([, name]) => toolList.appendChild(Object.assign(document.createElement("li"), {textContent: name})));
let shown = -1, story = -1;
function show(t) {
  chart.style.setProperty("--t", t.toFixed(4));
  const month = Math.round(t * LAST);
  if (month === shown) return;
  shown = month;
  const m = month + 5;
  $("date").textContent = `${MONTHS[m % 12]} ${2020 + Math.floor(m / 12)}`;
  scrub.value = month;
  scrub.setAttribute("aria-valuetext", $("date").textContent);
  chips.forEach((chip, i) => chip.classList.toggle("off", TOOLS[i][0] > month));
  const now = STORY.findLastIndex(s => s[0] <= month);
  if (now !== story) { story = now; [, $("role").textContent, $("did").textContent] = STORY[now]; }
}
scrub.hidden = false;
if (calm) {
  show(1);
  scrub.oninput = () => show(scrub.value / LAST);
} else {
  section.classList.add("run");
  let start = 0, length = 1, queued = false, run = 0;
  const HOLD = .06; // a short rest at both ends
  const measure = () => {
    start = section.getBoundingClientRect().top + scrollY - 50;
    length = section.offsetHeight - innerHeight + 50;
    draw();
  };
  const draw = () => {
    queued = false;
    const p = (scrollY - start) / length;
    show(Math.min(1, Math.max(0, (p - HOLD) / (1 - 2 * HOLD))));
  };
  const goTo = t => scrollTo({top: start + length * (HOLD + t * (1 - 2 * HOLD)), behavior: "instant"});
  const stop = () => { cancelAnimationFrame(run); run = 0; play.textContent = "Play"; };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, {passive: true});
  addEventListener("resize", measure);
  addEventListener("load", measure);
  document.fonts?.ready.then(measure);
  measure();
  scrub.oninput = () => { stop(); goTo(scrub.value / LAST); };
  play.hidden = false;
  play.onclick = () => {
    if (run) return stop();
    const from = shown >= LAST ? 0 : shown / LAST, began = performance.now();
    play.textContent = "Pause";
    const tick = time => {
      const t = Math.min(1, from + Math.max(0, time - began) / 14000);
      goTo(t);
      if (t < 1) run = requestAnimationFrame(tick); else stop();
    };
    run = requestAnimationFrame(tick);
  };
  for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, ev => { if (run && !(e === "keydown" && ev.target === play)) stop(); }, {passive: true});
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
