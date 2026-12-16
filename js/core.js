'use strict';
// 공용 도구: 수학, 난수, 노이즈, 입력
const TAU = Math.PI * 2, TS = 16;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function mulberry(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map(r => r.map(v => (v + .5) / 16));

const K = { down: {}, hit: {}, mouse: { x: 0, y: 0 }, useMouse: false };
// e.code를 쓰므로 한글 입력 상태에서도 조작된다
const BIND = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  attack: ['KeyJ', 'Mouse0'], dash: ['KeyK', 'Space'], skill: ['KeyL', 'Mouse2'], swap: ['KeyQ'],
  use: ['KeyE'], potion: ['KeyR'], flask: ['KeyT'], job: ['KeyF'], status: ['KeyC'], menu: ['KeyI', 'Escape', 'Tab'], map: ['KeyM'],
  f1: ['Digit1'], f2: ['Digit2'], f3: ['Digit3'], f4: ['Digit4'], f5: ['Digit5'], f6: ['Digit6']
};
const held = n => BIND[n].some(c => K.down[c]);
const hit = n => BIND[n].some(c => K.hit[c]);
function initInput(canvas) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    SND.unlock(); if (e.code === 'KeyN' && !e.repeat) return SND.toggle();
    if (UI.key(e)) { e.preventDefault(); return; }
    if (!e.repeat) K.hit[e.code] = true;
    K.down[e.code] = true;
    if (['KeyJ', 'KeyL'].includes(e.code)) K.useMouse = false;
  });
  addEventListener('keyup', e => { K.down[e.code] = false; });
  addEventListener('pointerdown', () => SND.unlock(), true);
  addEventListener('blur', () => { K.down = {}; if (G.mode === 'play' && !DEV.noPause) UI.openMenu(); });
  canvas.addEventListener('mousemove', e => { K.mouse.x = e.clientX / G.scale; K.mouse.y = e.clientY / G.scale; });
  canvas.addEventListener('mousedown', e => {
    SND.unlock(); K.useMouse = true;
    K.mouse.x = e.clientX / G.scale; K.mouse.y = e.clientY / G.scale;
    K.down['Mouse' + e.button] = true; K.hit['Mouse' + e.button] = true;
  });
  addEventListener('mouseup', e => { K.down['Mouse' + e.button] = false; });
  addEventListener('contextmenu', e => e.preventDefault());
}
const DEV = { noPause: false };
