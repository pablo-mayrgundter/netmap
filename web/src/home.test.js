import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHOTS, tourAt, stepMorph } from './home.js';

const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('the tour starts far out and arrives at the first shot', () => {
  const start = tourAt(0).cam;
  const first = tourAt(4.5).cam;
  assert.ok(start.zoom < first.zoom);
  assert.ok(close(first.longitude, SHOTS[0].lon) && close(first.latitude, SHOTS[0].lat) && close(first.zoom, SHOTS[0].zoom));
});

test('the loop ends where it began, a turn east, so it repeats seamlessly', () => {
  const a = SHOTS[0];
  const b = SHOTS[SHOTS.length - 1];
  assert.equal(b.lon - a.lon, 360);
  for (const k of ['lat', 'zoom', 'pitch', 'bearing', 'morph']) assert.equal(a[k], b[k], k);
  for (let i = 1; i < SHOTS.length; i++) assert.ok(SHOTS[i].lon > SHOTS[i - 1].lon, 'always east');
});

test('the camera moves continuously, with longitudes wrapped to [-180, 180)', () => {
  let prev = tourAt(0, { intro: false }).cam;
  for (let t = 0.05; t < 200; t += 0.05) {
    const { cam } = tourAt(t, { intro: false });
    assert.ok(cam.longitude >= -180 && cam.longitude < 180);
    const dLon = Math.abs(((cam.longitude - prev.longitude + 540) % 360) - 180);
    assert.ok(dLon < 3 && Math.abs(cam.zoom - prev.zoom) < 0.2 && cam.pitch >= 0, `jump at ${t.toFixed(2)}s`);
    prev = cam;
  }
});

test('the tour visits all three layouts', () => {
  const seen = new Set();
  for (let t = 0; t < 120; t += 0.5) seen.add(tourAt(t).morph);
  assert.deepEqual([...seen].sort(), [0, 0.5, 1]);
});

test('stepMorph walks the slider stops toward the target', () => {
  assert.equal(stepMorph(1, 0.5), 0.875);
  assert.equal(stepMorph(0.625, 0.5), 0.5);
  assert.equal(stepMorph(0, 1), 0.125);
  assert.equal(stepMorph(0.5, 0.5), 0.5);
  let m = 1;
  for (let i = 0; i < 10 && m !== 0; i++) m = stepMorph(m, 0);
  assert.equal(m, 0);
});

test('the telemetry names the shot, and the layout in words', async () => {
  const { layoutName } = await import('./home.js');
  assert.equal(tourAt(5).over, 'Earth');
  assert.match(tourAt(10).over, /^→ North Atlantic$/);
  assert.equal(layoutName(0), 'cyber');
  assert.equal(layoutName(0.5), 'hybrid');
  assert.equal(layoutName(1), 'geo');
  assert.equal(layoutName(0.75), 'hybrid → geo 50%');
});
