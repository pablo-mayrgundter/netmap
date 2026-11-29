// The home screen (netmap.live's front door): the title, a search, a few
// scenes to open, and behind them the globe flying itself round the world,
// through the three layouts. Shown at the bare URL only; a permalink (any
// hash) goes straight to its view. Esc, a click on the scene, or anything
// picked here leaves it, and the view carries on from where the tour was.

// --- the tour --------------------------------------------------------------
// Shots on the globe: camera (zoom in globe units) and the layout to be in
// (morph: 0 = cyber, 0.5 = hybrid, 1 = geo). Longitudes only grow, so the
// camera always flies east; the loop's last shot is its first, a turn later.
export const SHOTS = [
  { name: 'Earth', lon: -40, lat: 22, zoom: 1.4, pitch: 0, bearing: 0, morph: 1, hold: 1.5 },
  { name: 'North Atlantic', lon: -14, lat: 44, zoom: 2.7, pitch: 50, bearing: -18, morph: 1, hold: 2 }, // the Atlantic's cables
  { name: 'Europe', lon: 9, lat: 48, zoom: 3.5, pitch: 60, bearing: 12, morph: 1, hold: 2.5 }, // Europe's IXPs
  { name: 'Middle East', lon: 52, lat: 32, zoom: 1.9, pitch: 25, bearing: 0, morph: 0.5, hold: 1.5 }, // hybrid
  { name: 'East Asia', lon: 112, lat: 26, zoom: 2.9, pitch: 52, bearing: 22, morph: 0.5, hold: 2.5 }, // East Asia
  { name: 'Cyberspace', lon: 175, lat: 12, zoom: 2.0, pitch: 5, bearing: 0, morph: 0, hold: 3 }, // cyberspace: pure topology
  { name: 'North America', lon: 262, lat: 38, zoom: 2.9, pitch: 55, bearing: -14, morph: 1, hold: 2.5 }, // North America
  { name: 'Earth', lon: 320, lat: 22, zoom: 1.4, pitch: 0, bearing: 0, morph: 1, hold: 0 },
];
const FLY_S = 7; // seconds from one shot to the next
// The way in: from far out, rushing to the first shot.
const INTRO = { lon: -95, lat: 10, zoom: -0.8, pitch: 0, bearing: 0, morph: 1 };
const INTRO_S = 4.5;

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;

// Between two shots, eased, with a hop: the camera pulls back mid-flight in
// proportion to the distance, as a flyTo does, so long legs whoosh.
function fly(a, b, t) {
  const e = smoother(t);
  const dist = Math.hypot(b.lon - a.lon, b.lat - a.lat);
  const hop = Math.min(1, dist / 120) * 0.9 * Math.sin(Math.PI * e);
  return {
    longitude: lerp(a.lon, b.lon, e),
    latitude: lerp(a.lat, b.lat, e),
    zoom: lerp(a.zoom, b.zoom, e) - hop,
    pitch: Math.max(0, lerp(a.pitch, b.pitch, e) * (1 - 0.6 * Math.sin(Math.PI * e) * Math.min(1, dist / 60))),
    bearing: lerp(a.bearing, b.bearing, e),
  };
}

const wrapLon = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const loopS = SHOTS.reduce((s, x, i) => s + (i < SHOTS.length - 1 ? x.hold + FLY_S : 0), 0);

// The tour at t seconds: { cam, morph, over }, over naming the shot it's at
// or heading for. The layout changes as each flight
// starts, so the nodes glide to the new one while the camera moves.
export function tourAt(t, { intro = true } = {}) {
  if (intro && t < INTRO_S) {
    const cam = fly(INTRO, SHOTS[0], t / INTRO_S);
    return { cam: { ...cam, longitude: wrapLon(cam.longitude) }, morph: SHOTS[0].morph, over: SHOTS[0].name };
  }
  if (intro) t -= INTRO_S;
  t = ((t % loopS) + loopS) % loopS;
  for (let i = 0; i < SHOTS.length - 1; i++) {
    const a = SHOTS[i];
    const b = SHOTS[i + 1];
    if (t < a.hold) return { cam: { ...fly(a, a, 0), longitude: wrapLon(a.lon) }, morph: a.morph, over: a.name };
    t -= a.hold;
    if (t < FLY_S || i === SHOTS.length - 2) {
      const cam = fly(a, b, Math.min(1, t / FLY_S));
      return { cam: { ...cam, longitude: wrapLon(cam.longitude) }, morph: b.morph, over: `→ ${b.name}` };
    }
    t -= FLY_S;
  }
  return { cam: fly(SHOTS[0], SHOTS[0], 0), morph: SHOTS[0].morph, over: SHOTS[0].name };
}

// The slider's stops (12.5% apart): a layout change steps through them, one
// every STEP_S, rather than jumping, so it reads as a morph.
const STOP = 0.125;
const STEP_S = 0.45;
export function stepMorph(current, target) {
  if (Math.abs(target - current) < 1e-6) return target;
  const next = current + Math.sign(target - current) * STOP;
  return Math.abs(target - current) <= STOP ? target : Math.round(next / STOP) * STOP;
}

// The layout slider's position in words, for the telemetry.
export function layoutName(m) {
  if (m < 0.06) return 'cyber';
  if (m > 0.94) return 'geo';
  if (Math.abs(m - 0.5) < 0.06) return 'hybrid';
  return m < 0.5 ? `cyber → hybrid ${Math.round(m * 200)}%` : `hybrid → geo ${Math.round((m - 0.5) * 200)}%`;
}

// The title decodes: each letter flickers through glyphs, then locks, left
// to right. Resolves when it's done.
const GLYPHS = '0123456789ABCDEF#$%&*+<>/\\|=_';
function decode(spans, { lockMs = 110, startMs = 250, tickMs = 45 } = {}) {
  const final = spans.map((s) => s.textContent);
  const t0 = performance.now();
  spans.forEach((s) => s.classList.add('scrambling'));
  return new Promise((resolve) => {
    const id = setInterval(() => {
      const dt = performance.now() - t0;
      let done = true;
      spans.forEach((s, i) => {
        if (dt >= startMs + i * lockMs) {
          s.textContent = final[i];
          s.classList.remove('scrambling');
        } else {
          done = false;
          s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
      });
      if (done) clearInterval(id), resolve();
    }, tickMs);
  });
}

// --- the screen ------------------------------------------------------------

/**
 * @param {object} o
 * @param {(cam: object) => void} o.setCamera  the globe's camera, each frame
 * @param {() => number} o.getMorph
 * @param {(m: number) => void} o.setMorph
 * @param {(q: string) => number[]} o.search   nodes matching q
 * @param {(i: number) => string} o.label      a node's search row: AS number, name
 * @param {(i: number) => void} o.pick         a search result was chosen
 * @param {() => void} o.onExit                the home screen is gone
 */
export function createHome(o) {
  const root = document.documentElement;
  const el = document.getElementById('home');
  const input = el.querySelector('.home-search input');
  const list = el.querySelector('.home-search .results');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = true;
  let raf = 0;
  let t0 = 0;
  let paused = 0; // time spent while the tab was hidden or the user was typing, taken out of the tour
  let pausedAt = 0;
  let lastStep = 0;
  let target = 1;

  root.classList.add('home-on');
  el.hidden = false;
  if (!reduced) decode([...el.querySelectorAll('.home-title span')]);

  // Telemetry, a few times a second.
  const hud = Object.fromEntries([...el.querySelectorAll('.home-hud [data-k]')].map((b) => [b.dataset.k, b]));
  let hudAt = 0;
  const showHud = (shot) => {
    hud.layout.textContent = layoutName(o.getMorph());
    hud.over.textContent = shot.over;
    const { latitude: la, longitude: lo } = shot.cam;
    hud.cam.textContent = `${Math.abs(la).toFixed(1)}°${la < 0 ? 'S' : 'N'} ${Math.abs(lo).toFixed(1)}°${lo < 0 ? 'W' : 'E'}`;
  };

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (pausedAt) return;
    const t = (now - t0 - paused) / 1000;
    const shot = tourAt(t);
    o.setCamera(shot.cam);
    target = shot.morph;
    if (now - hudAt > 150) (hudAt = now), showHud(shot);
    if (now - lastStep > STEP_S * 1000 && Math.abs(o.getMorph() - target) > 1e-6) {
      lastStep = now;
      o.setMorph(stepMorph(o.getMorph(), target));
    }
  };

  // The data's in and the globe has drawn: the title moves up, the rest
  // fades in, and the tour starts.
  function ready(counts) {
    if (!active || el.classList.contains('ready')) return;
    if (counts) {
      const fmt = (x) => x.toLocaleString('en-US');
      hud.nodes.textContent = fmt(counts.nodes);
      hud.links.textContent = fmt(counts.edges);
    }
    const title = el.querySelector('.home-title');
    const before = title.getBoundingClientRect();
    el.classList.add('ready');
    const after = title.getBoundingClientRect();
    if (!reduced) {
      title.animate([{ transform: `translateY(${before.top - after.top}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.1,1)' });
    }
    if (reduced) {
      const shot = tourAt(INTRO_S); // the first shot, held
      o.setCamera(shot.cam);
      showHud(shot);
      return;
    }
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function exit() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    // Settle on the layout the tour was heading for.
    if (Math.abs(o.getMorph() - target) > 1e-6 && el.classList.contains('ready')) o.setMorph(target);
    root.classList.remove('home-on');
    el.classList.add('leaving');
    setTimeout(() => (el.hidden = true), 600);
    document.removeEventListener('visibilitychange', onVisibility);
    o.onExit();
  }

  const pause = (on) => {
    if (on && !pausedAt) pausedAt = performance.now();
    else if (!on && pausedAt) (paused += performance.now() - pausedAt), (pausedAt = 0);
  };
  const onVisibility = () => pause(document.hidden);
  document.addEventListener('visibilitychange', onVisibility);

  // Search: the same matches as the map's own.
  let items = [];
  let sel = 0;
  const draw = () => {
    list.innerHTML = items.map((i, j) => `<li data-i="${i}" class="${j === sel ? 'active' : ''}">${o.label(i)}</li>`).join('');
  };
  const pick = (i) => {
    exit();
    o.pick(i);
  };
  input.addEventListener('input', () => {
    items = o.search(input.value).slice(0, 8);
    sel = 0;
    draw();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') sel = Math.min(sel + 1, items.length - 1);
    else if (e.key === 'ArrowUp') sel = Math.max(sel - 1, 0);
    else if (e.key === 'Enter' && items[sel] !== undefined) return pick(items[sel]);
    else if (e.key === 'Escape') {
      e.stopPropagation();
      if (input.value) (input.value = ''), (items = []), draw();
      else exit();
      return;
    } else return;
    e.preventDefault();
    draw();
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) pick(Number(li.dataset.i));
  });

  // The scenes are permalinks: following one leaves home, and the map's own
  // hashchange applies it.
  el.querySelectorAll('.home-card').forEach((a) => a.addEventListener('click', () => exit()));
  el.querySelector('.home-explore').addEventListener('click', () => exit());
  // A click or a wheel on the scene itself (not on the console) takes you in.
  const onScene = (e) => el.classList.contains('ready') && !e.target.closest('.home-content > *, .home-bar, .home-hud');
  el.addEventListener('pointerdown', (e) => onScene(e) && exit());
  el.addEventListener('wheel', (e) => onScene(e) && exit(), { passive: true });
  // The map's keys wait until you're in: Esc goes in, and typing searches.
  window.addEventListener('keydown', (e) => {
    if (!active || e.target === input) return;
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      exit();
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.stopImmediatePropagation();
      if (el.classList.contains('ready')) input.focus(); // the key then types into it
      else e.preventDefault();
    }
  }, true);
  window.addEventListener('hashchange', () => exit());

  return {
    get active() {
      return active;
    },
    ready,
    exit,
  };
}
