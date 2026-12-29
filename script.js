"use strict";
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
if (!calm) { dirty(); clean(1300); }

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
  [48, "Software engineer, Orange Services", "Moving telecom services between systems, building import pipelines and writing Python tools."],
];
const TOOLS = [[12, "Selenium"], [15, "SQL"], [18, "JavaScript"], [18, "OutSystems"], [24, "Oracle Database"], [24, "Oracle APEX"], [24, "Informatica PowerCenter"],
  [48, "PL/SQL"], [48, "Python"], [48, "REST APIs"], [48, "SNMP"], [48, "LDAP"], [78, "FastAPI"], [78, "Local AI models"]];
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
