// Procedural 512x512 sprites. Shapes are described in a 48x48 design space and scaled up,
// then a bevel pass (light top-left, dark bottom-right) and an outline are applied.
export const SPRITE_SIZE = 512;

// Bosses use idle0, idle1 and attack. Avatars also have 'slash' (a sideways sweep) and 'special' (their class move).
export type Pose = 'idle0' | 'idle1' | 'attack' | 'slash' | 'special';
type Grid = Array<string | null>;
type Pixels = Uint8ClampedArray<ArrayBuffer>;

const DESIGN = 48;
const N = SPRITE_SIZE;
const S = N / DESIGN;
const EDGE = Math.round(S / 2);
const OUTLINE = '#1a1626';

function newGrid(): Grid {
  return new Array<string | null>(N * N).fill(null);
}

function put(g: Grid, x: number, y: number, c: string): void {
  rect(g, x, y, 1, 1, c);
}

function toRgb(hex: string): number {
  const h = hex.slice(1);
  return parseInt(h.length === 3 ? [...h].map((ch) => ch + ch).join('') : h, 16);
}

function mix(hex: string, target: number, amount: number): string {
  const n = toRgb(hex);
  const ch = (shift: number) => {
    const v = (n >> shift) & 255;
    return Math.round(v + (target - v) * amount);
  };
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

const lighten = (c: string, a = 0.3) => mix(c, 255, a);
const darken = (c: string, a = 0.3) => mix(c, 0, a);

function rect(g: Grid, x: number, y: number, w: number, h: number, c: string): void {
  const x0 = Math.max(0, Math.round(x * S));
  const x1 = Math.min(N, Math.round((x + w) * S));
  const y0 = Math.max(0, Math.round(y * S));
  const y1 = Math.min(N, Math.round((y + h) * S));
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) g[py * N + px] = c;
}

function plot(g: Grid, px: number, py: number, c: string): void {
  if (px >= 0 && py >= 0 && px < N && py < N) g[py * N + px] = c;
}

// Ellipse with three shading bands, lit from the top-left.
function blob(g: Grid, cx: number, cy: number, rx: number, ry: number, c: string): void {
  const light = lighten(c);
  const dark = darken(c);
  const X = cx * S;
  const Y = cy * S;
  const RX = rx * S;
  const RY = ry * S;
  for (let py = Math.floor(Y - RY); py <= Math.ceil(Y + RY); py++) {
    for (let px = Math.floor(X - RX); px <= Math.ceil(X + RX); px++) {
      const dx = (px + 0.5 - X) / RX;
      const dy = (py + 0.5 - Y) / RY;
      if (dx * dx + dy * dy > 1) continue;
      const s = (-dx - dy) / 2;
      plot(g, px, py, s > 0.45 ? light : s < -0.3 ? dark : c);
    }
  }
}

function line(g: Grid, x0: number, y0: number, x1: number, y1: number, c: string, thick = 1): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 0.2) * S;
  const r = (Math.max(thick, 1) * S) / 2;
  for (let i = 0; i <= steps; i++) {
    const X = (x0 + ((x1 - x0) * i) / steps) * S;
    const Y = (y0 + ((y1 - y0) * i) / steps) * S;
    for (let py = Math.floor(Y - r); py <= Math.ceil(Y + r); py++) {
      for (let px = Math.floor(X - r); px <= Math.ceil(X + r); px++) {
        if ((px + 0.5 - X) ** 2 + (py + 0.5 - Y) ** 2 <= r * r) plot(g, px, py, c);
      }
    }
  }
}

function poly(g: Grid, pts: Array<[number, number]>, c: string): void {
  const sp = pts.map(([x, y]) => [x * S, y * S] as const);
  const ys = sp.map((p) => p[1]);
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
    const xs: number[] = [];
    for (let i = 0; i < sp.length; i++) {
      const [ax, ay] = sp[i];
      const [bx, by] = sp[(i + 1) % sp.length];
      const sy = py + 0.5;
      if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let px = Math.round(xs[i]); px < Math.round(xs[i + 1]); px++) plot(g, px, py, c);
    }
  }
}

const mirrorX = (pts: Array<[number, number]>): Array<[number, number]> => pts.map(([x, y]) => [DESIGN - 1 - x, y]);

function filledAt(g: Grid, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < N && y < N && g[y * N + x] !== null;
}

function finish(g: Grid): Pixels {
  const out = g.slice();
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = g[y * N + x];
      if (c === null) continue;
      if (!filledAt(g, x, y - EDGE) || !filledAt(g, x - EDGE, y)) out[y * N + x] = lighten(c, 0.22);
      else if (!filledAt(g, x, y + EDGE) || !filledAt(g, x + EDGE, y)) out[y * N + x] = darken(c, 0.28);
    }
  }
  // Grow the outline outward one pixel per pass.
  let mask = g.map((c) => c !== null);
  for (let pass = 0; pass < EDGE; pass++) {
    const next = mask.slice();
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (mask[y * N + x]) continue;
        const near =
          (x > 0 && mask[y * N + x - 1]) || (x < N - 1 && mask[y * N + x + 1]) ||
          (y > 0 && mask[(y - 1) * N + x]) || (y < N - 1 && mask[(y + 1) * N + x]);
        if (near) {
          next[y * N + x] = true;
          out[y * N + x] = OUTLINE;
        }
      }
    }
    mask = next;
  }
  const rgba = new Uint8ClampedArray(N * N * 4);
  out.forEach((c, i) => {
    if (c === null) return;
    const n = toRgb(c);
    rgba[i * 4] = (n >> 16) & 255;
    rgba[i * 4 + 1] = (n >> 8) & 255;
    rgba[i * 4 + 2] = n & 255;
    rgba[i * 4 + 3] = 255;
  });
  return rgba;
}

function drawRobot(g: Grid, pose: Pose): void {
  const steel = '#9aa5b8';
  const dark = '#3b4256';
  const black = '#12141f';
  const atk = pose === 'attack';
  const alt = pose === 'idle1';

  rect(g, 23, 2, 2, 7, dark);
  blob(g, 24, 3, 3, 3, atk || !alt ? '#ff3b3b' : '#7a2a2a');

  rect(g, 8, 14, 3, 8, dark);
  rect(g, 37, 14, 3, 8, dark);
  rect(g, 11, 9, 26, 18, steel);
  rect(g, 13, 10, 22, 1, lighten(steel));
  rect(g, 14, 13, 20, 8, black);
  if (atk) {
    rect(g, 16, 15, 6, 4, '#ff3b3b');
    rect(g, 26, 15, 6, 4, '#ff3b3b');
    line(g, 13, 11, 22, 14, '#222a3a', 2);
    line(g, 35, 11, 26, 14, '#222a3a', 2);
  } else if (alt) {
    rect(g, 17, 17, 5, 1, '#6fe0ff');
    rect(g, 27, 17, 5, 1, '#6fe0ff');
  } else {
    rect(g, 17, 15, 5, 3, '#6fe0ff');
    rect(g, 27, 15, 5, 3, '#6fe0ff');
  }
  rect(g, 17, 23, 14, 3, black);
  for (let x = 18; x < 31; x += 2) rect(g, x, 23, 1, 3, steel);
  put(g, 13, 12, '#cfd8ea');
  put(g, 34, 12, '#cfd8ea');

  rect(g, 20, 27, 8, 3, dark);
  rect(g, 9, 30, 30, 13, steel);
  rect(g, 17, 32, 14, 9, dark);
  rect(g, 19, 34, 3, 3, atk ? '#ff3b3b' : '#4cd38a');
  rect(g, 24, 34, 3, 3, '#4aa3ff');
  rect(g, 28, 34, 2, 3, '#f5b83d');
  rect(g, 19, 38, 10, 1, '#cfd8ea');
  blob(g, 8, 32, 4, 4, dark);
  blob(g, 40, 32, 4, 4, dark);

  if (atk) {
    rect(g, 3, 17, 6, 15, steel);
    rect(g, 39, 17, 6, 15, steel);
    blob(g, 6, 14, 5, 5, dark);
    blob(g, 42, 14, 5, 5, dark);
  } else {
    const dy = alt ? -1 : 0;
    rect(g, 3, 33 + dy, 6, 9, steel);
    rect(g, 39, 33 + dy, 6, 9, steel);
    blob(g, 6, 43 + dy, 4, 3, dark);
    blob(g, 42, 43 + dy, 4, 3, dark);
  }

  rect(g, 14, 43, 8, 4, dark);
  rect(g, 26, 43, 8, 4, dark);
}

function drawHydra(g: Grid, pose: Pose): void {
  const green = '#3fae5a';
  const belly = '#c9e8a0';
  const atk = pose === 'attack';
  const s = pose === 'idle1' ? 2 : -2;

  blob(g, 24, 40, 19, 7, green);
  blob(g, 24, 43, 12, 4, belly);
  for (let py = 34 * S; py < N; py++) {
    for (let px = 6 * S; px < 42 * S; px++) {
      const i = py * N + px;
      if (g[i] === green && (Math.floor(px / S) + 2 * Math.floor(py / S)) % 6 === 0) g[i] = darken(green, 0.22);
    }
  }

  const heads = atk
    ? [{ bx: 14, hx: 15, hy: 24 }, { bx: 24, hx: 24, hy: 19 }, { bx: 34, hx: 33, hy: 24 }]
    : [{ bx: 14, hx: 10 + s, hy: 14 }, { bx: 24, hx: 24 - s, hy: 8 }, { bx: 34, hx: 38 + s, hy: 14 }];

  heads.forEach((h, i) => {
    const mx = (h.bx + h.hx) / 2 + (i === 1 ? -s * 1.5 : s * 1.5);
    const my = (36 + h.hy) / 2;
    line(g, h.bx, 37, mx, my, green, 6);
    line(g, mx, my, h.hx, h.hy + 2, green, 6);
  });

  heads.forEach((h) => {
    blob(g, h.hx, h.hy, 7, 5, green);
    rect(g, h.hx - 5, h.hy - 3, 3, 3, '#ffe24a');
    rect(g, h.hx + 3, h.hy - 3, 3, 3, '#ffe24a');
    put(g, h.hx - 4, h.hy - 2, '#111');
    put(g, h.hx + 4, h.hy - 2, '#111');
    put(g, h.hx - 1, h.hy, '#14381f');
    put(g, h.hx + 1, h.hy, '#14381f');
    if (atk) {
      rect(g, h.hx - 4, h.hy + 2, 9, 5, '#5a0f1f');
      rect(g, h.hx - 4, h.hy + 2, 1, 2, '#fff');
      rect(g, h.hx + 4, h.hy + 2, 1, 2, '#fff');
      rect(g, h.hx, h.hy + 7, 1, 4, '#ff4d6d');
      put(g, h.hx - 1, h.hy + 11, '#ff4d6d');
      put(g, h.hx + 1, h.hy + 11, '#ff4d6d');
    } else {
      line(g, h.hx - 4, h.hy + 3, h.hx + 4, h.hy + 3, '#14381f');
      if (pose === 'idle1') {
        rect(g, h.hx, h.hy + 4, 1, 4, '#ff4d6d');
        put(g, h.hx - 1, h.hy + 8, '#ff4d6d');
        put(g, h.hx + 1, h.hy + 8, '#ff4d6d');
      }
    }
  });
}

function drawDragon(g: Grid, pose: Pose): void {
  const red = '#d63a2f';
  const wing = '#a02b24';
  const bone = '#2a0a0a';
  const belly = '#f2c46b';
  const atk = pose === 'attack';
  const wy = atk ? -4 : pose === 'idle1' ? 4 : 0;

  const leftWing: Array<[number, number]> = [[16, 22], [2, 6 + wy], [4, 18 + wy], [1, 26 + wy], [8, 28], [7, 34], [16, 33]];
  poly(g, leftWing, wing);
  poly(g, mirrorX(leftWing), wing);
  line(g, 16, 22, 2, 6 + wy, bone);
  line(g, 31, 22, 45, 6 + wy, bone);
  line(g, 15, 26, 4, 18 + wy, bone);
  line(g, 32, 26, 43, 18 + wy, bone);

  line(g, 34, 40, 43, 42, red, 4);
  line(g, 43, 42, 46, 35, red, 3);
  poly(g, [[44, 34], [47, 28], [47, 36]], '#e8dcc0');

  blob(g, 24, 33, 10, 11, red);
  blob(g, 24, 35, 6, 9, belly);
  for (let y = 28; y < 43; y += 3) rect(g, 19, y, 10, 1, darken(belly, 0.25));
  blob(g, 16, 43, 5, 4, red);
  blob(g, 32, 43, 5, 4, red);
  for (const x of [13, 16, 19, 29, 32, 35]) put(g, x, 46, '#e8dcc0');

  blob(g, 24, 21, 6, 5, red);
  blob(g, 24, 13, 9, 7, red);
  blob(g, 24, 17, 5, 3, darken(red, 0.15));
  poly(g, [[16, 9], [12, 1], [19, 7]], '#e8dcc0');
  poly(g, mirrorX([[16, 9], [12, 1], [19, 7]]), '#e8dcc0');
  rect(g, 18, 10, 4, 2, '#ffd23f');
  rect(g, 26, 10, 4, 2, '#ffd23f');
  rect(g, 20, 10, 1, 2, '#111');
  rect(g, 27, 10, 1, 2, '#111');
  line(g, 17, 8, 22, 10, '#5a1510');
  line(g, 30, 8, 25, 10, '#5a1510');
  put(g, 22, 16, bone);
  put(g, 25, 16, bone);

  if (atk) {
    rect(g, 19, 18, 10, 4, '#3a0a0a');
    poly(g, [[20, 20], [28, 20], [37, 47], [11, 47]], '#ff7a1a');
    poly(g, [[22, 21], [26, 21], [31, 46], [17, 46]], '#ffd23f');
    poly(g, [[23, 22], [25, 22], [27, 44], [21, 44]], '#fff6c0');
  } else {
    line(g, 20, 19, 28, 19, bone);
    put(g, 21, 20, '#fff');
    put(g, 27, 20, '#fff');
  }
}

function drawKing(g: Grid, pose: Pose): void {
  const gold = '#ffcc33';
  const ink = '#2b2540';
  const atk = pose === 'attack';
  const phase = pose === 'idle1' ? 1 : atk ? 2 : 0;
  const bands = ['#8e9bb5', '#b9c3d6', '#dfe6f5', '#6f7d99'];

  for (let y = 12; y <= 46; y++) {
    const t = (y - 12) / 34;
    const half = 17 * (1 - t) + 2;
    const cx = 24 + Math.sin(y * 0.35 + phase * 1.6) * 3 * t;
    rect(g, Math.round(cx - half), y, Math.round(half * 2), 1, bands[((y >> 1) + phase * 2) % 4]);
  }

  blob(g, 24, 20, 14, 7, '#c9d2e6');
  rect(g, 16, 17, 5, 4, '#fff6c0');
  rect(g, 28, 17, 5, 4, '#fff6c0');
  rect(g, 18, 18, 2, 3, atk ? '#ff3b3b' : '#111');
  rect(g, 29, 18, 2, 3, atk ? '#ff3b3b' : '#111');
  line(g, 15, 15, 21, 18, ink, 2);
  line(g, 33, 15, 27, 18, ink, 2);
  if (atk) {
    rect(g, 18, 24, 12, 5, ink);
    rect(g, 19, 24, 2, 2, '#fff');
    rect(g, 27, 24, 2, 2, '#fff');
  } else {
    rect(g, 19, 25, 10, 2, ink);
  }

  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + phase * 0.9;
    rect(g, Math.round(24 + Math.cos(a) * 21), Math.round(31 + Math.sin(a) * 8), 2, 2, '#7a6a55');
  }
  if (atk) {
    line(g, 4, 14, 9, 22, '#ffe24a', 2);
    line(g, 9, 22, 5, 24, '#ffe24a', 2);
    line(g, 5, 24, 11, 35, '#ffe24a', 2);
    line(g, 43, 14, 38, 22, '#ffe24a', 2);
    line(g, 38, 22, 42, 24, '#ffe24a', 2);
    line(g, 42, 24, 36, 35, '#ffe24a', 2);
  }

  rect(g, 14, 7, 20, 5, gold);
  for (let k = 0; k < 5; k++) {
    const tip = 15 + k * 4.5;
    poly(g, [[tip - 2.5, 7], [tip, 1], [tip + 2.5, 7]], gold);
    put(g, tip, 2, '#e6334a');
  }
  rect(g, 18, 8, 2, 2, '#e6334a');
  rect(g, 23, 8, 2, 2, '#4aa3ff');
  rect(g, 28, 8, 2, 2, '#e6334a');
}

function carve(g: Grid, cx: number, cy: number, rx: number, ry: number): void {
  const X = cx * S;
  const Y = cy * S;
  const RX = rx * S;
  const RY = ry * S;
  for (let py = Math.floor(Y - RY); py <= Math.ceil(Y + RY); py++) {
    for (let px = Math.floor(X - RX); px <= Math.ceil(X + RX); px++) {
      const dx = (px + 0.5 - X) / RX;
      const dy = (py + 0.5 - Y) / RY;
      if (dx * dx + dy * dy <= 1 && px >= 0 && py >= 0 && px < N && py < N) g[py * N + px] = null;
    }
  }
}

function wheel(g: Grid, cx: number, cy: number): void {
  blob(g, cx, cy, 8, 8, '#2b2f3f');
  blob(g, cx, cy, 6.4, 6.4, '#9aa5b8');
  carve(g, cx, cy, 5.5, 5.5);
  for (const [dx, dy] of [[0, 5.5], [5.5, 0], [3.9, 3.9], [3.9, -3.9]]) {
    line(g, cx - dx, cy - dy, cx + dx, cy + dy, '#cfd8ea');
  }
  blob(g, cx, cy, 1.5, 1.5, '#cfd8ea');
}

// Side-view road bike; `b` shifts it up or down.
function drawBike(g: Grid, b: number): void {
  const frame = '#e6334a';
  const rearX = 10;
  const frontX = 38;
  const hubY = 36 + b;
  wheel(g, rearX, hubY);
  wheel(g, frontX, hubY);
  const bb: [number, number] = [21, 36 + b];
  const seat: [number, number] = [16.5, 25 + b];
  const head: [number, number] = [32, 25 + b];
  const headLow: [number, number] = [33.5, 29 + b];
  line(g, rearX, hubY, bb[0], bb[1], frame, 2);
  line(g, rearX, hubY, seat[0], seat[1], frame, 2);
  line(g, seat[0], seat[1], bb[0], bb[1], frame, 2.4);
  line(g, seat[0], seat[1], head[0], head[1], frame, 2.4);
  line(g, bb[0], bb[1], headLow[0], headLow[1], frame, 2.8);
  line(g, headLow[0], headLow[1], frontX, hubY, '#9aa5b8', 2);
  line(g, seat[0], seat[1], seat[0] - 0.5, 22.5 + b, '#9aa5b8', 1.5);
  rect(g, 13, 21.4 + b, 7, 2, '#222a3a');
  line(g, head[0], head[1], 33, 21.5 + b, '#9aa5b8', 1.5);
  line(g, 31, 21 + b, 37, 21 + b, '#222a3a', 1.6);
  blob(g, bb[0], bb[1], 3, 3, '#9aa5b8');
  rect(g, bb[0] - 1, bb[1] + 2, 4, 1.2, '#222a3a');
}

function drawTriathlete(g: Grid, pose: Pose): void {
  const skin = '#f08a6a';
  const suit = '#ff7a1a';
  const dark = '#222a3a';
  const helmet = '#2f80ed';
  const fin = '#7cff3a';
  const white = '#ffffff';
  const atk = pose === 'attack';
  const alt = pose === 'idle1';

  // Bicycle (bike): walked beside him, or hoisted up when he attacks
  drawBike(g, atk ? -12 : alt ? -1 : 0);

  // Legs and swim fins (swim)
  rect(g, 17, 38, 14, 5, dark);
  rect(g, 18, 42, 5, 3, skin);
  rect(g, 25, 42, 5, 3, skin);
  const lift = alt ? 2 : 0;
  poly(g, [[14, 44 - lift], [22, 44 - lift], [22, 47 - lift], [8, 47 - lift]], fin);
  poly(g, [[26, 44], [34, 44], [39, 47], [26, 47]], fin);

  // Tri-suit with a race bib (run)
  blob(g, 24, 31, 11, 8, suit);
  rect(g, 14, 32, 20, 2, dark);
  rect(g, 21, 26, 6, 7, white);
  rect(g, 24, 27, 1, 5, dark);
  rect(g, 23, 28, 1, 1, dark);

  // Arms: hand on the handlebars, jogging, or gripping the raised bike in rage
  if (atk) {
    line(g, 13, 27, 5, 18, skin, 4);
    line(g, 35, 27, 43, 18, skin, 4);
    blob(g, 5, 16, 3.2, 3.2, skin);
    blob(g, 43, 16, 3.2, 3.2, skin);
  } else if (alt) {
    line(g, 13, 27, 8, 31, skin, 4);
    line(g, 35, 27, 36, 22, skin, 4);
    blob(g, 8, 30, 3.2, 3.2, skin);
    blob(g, 36, 20.5, 3.2, 3.2, skin);
  } else {
    line(g, 13, 27, 9, 36, skin, 4);
    line(g, 35, 27, 36, 23, skin, 4);
    blob(g, 9, 38, 3.2, 3.2, skin);
    blob(g, 36, 21.5, 3.2, 3.2, skin);
  }

  // Head, with a flushed angry face
  blob(g, 24, 18, 8, 8, skin);
  blob(g, 17.5, 21, 2.2, 2, '#e8584a');
  blob(g, 30.5, 21, 2.2, 2, '#e8584a');

  // Aero helmet (bike) with goggles pushed up on the forehead (swim)
  blob(g, 24, 10, 10, 6, helmet);
  rect(g, 18, 6, 2, 6, white);
  rect(g, 23, 5, 2, 6, white);
  rect(g, 28, 6, 2, 6, white);
  line(g, 15, 12, 15, 20, dark);
  line(g, 33, 12, 33, 20, dark);
  rect(g, 14, 13, 20, 2, dark);
  blob(g, 19.5, 14, 3.6, 2.5, '#6fe0ff');
  blob(g, 28.5, 14, 3.6, 2.5, '#6fe0ff');

  // Always angry: heavy brows, glaring eyes, gritted teeth
  rect(g, 17, 18, 5, 3, white);
  rect(g, 26, 18, 5, 3, white);
  rect(g, 19, 19, 2, 2, atk ? '#ff2b2b' : '#7a1b12');
  rect(g, 27, 19, 2, 2, atk ? '#ff2b2b' : '#7a1b12');
  line(g, atk ? 15 : 16, atk ? 14 : 16, 23, 19, dark, 2);
  line(g, atk ? 33 : 32, atk ? 14 : 16, 25, 19, dark, 2);
  if (atk) {
    rect(g, 18, 21, 12, 6, dark);
    rect(g, 19, 22, 10, 2, white);
    rect(g, 21, 25, 6, 1, '#ff4d6d');
  } else {
    rect(g, 18, 21, 12, 5, dark);
    rect(g, 19, 22, 10, 3, white);
    for (const x of [21, 23, 25, 27]) rect(g, x, 22, 1, 3, dark);
  }

  // Steam from the ears
  const puff = '#eef3ff';
  const dy = alt ? -2 : 0;
  blob(g, 8, 17 + dy, 2.4, 2.4, puff);
  blob(g, 40, 17 + dy, 2.4, 2.4, puff);
  if (atk) {
    blob(g, 5, 11, 3, 3, puff);
    blob(g, 43, 11, 3, 3, puff);
  }
}

function drawBull(g: Grid, pose: Pose): void {
  const brown = '#8b4a2b';
  const dark = '#5a2e1a';
  const cream = '#f2e6d0';
  const pink = '#e8b9a0';
  const white = '#ffffff';
  const atk = pose === 'attack';
  const alt = pose === 'idle1';
  const hy = atk ? 4 : 0;

  // Stomping front hooves
  rect(g, 13, 38, 6, 6, dark);
  rect(g, 29, 38, 6, 6 - (alt ? 2 : 0), dark);
  blob(g, 16, 45, 4, 2.4, '#1a1a1a');
  blob(g, 32, 45 - (alt ? 2 : 0), 4, 2.4, '#1a1a1a');
  if (alt) {
    blob(g, 10, 46, 2.2, 1.4, '#c9b79a');
    blob(g, 38, 46, 2.6, 1.6, '#c9b79a');
  }

  // Massive shoulders and body
  blob(g, 24, 33 + hy / 2, 15, 10, brown);
  blob(g, 24, 27 + hy / 2, 12, 8, brown);
  blob(g, 20, 31 + hy / 2, 4, 3, darken(brown, 0.18));

  // Horns
  const horn = (x0: number, x1: number, x2: number) => {
    line(g, x0, 15 + hy, x1, 14 + hy, cream, 3);
    line(g, x1, 14 + hy, x2, 5 + hy, cream, 3);
  };
  horn(17, 9, 7);
  horn(30, 38, 40);

  // Head, ears and a white blaze
  blob(g, 11.5, 17 + hy, 3.4, 2, brown);
  blob(g, 36.5, 17 + hy, 3.4, 2, brown);
  blob(g, 24, 19 + hy, 9.5, 8.5, '#a65a32');
  blob(g, 24, 15 + hy, 2, 4, cream);

  // Snout with nostrils and a gold nose ring
  blob(g, 24, 25 + hy, 6, 4.2, pink);
  rect(g, 20.5, 24 + hy, 2, 2, dark);
  rect(g, 25.5, 24 + hy, 2, 2, dark);
  blob(g, 24, 29.5 + hy, 2.6, 2.6, '#f5b83d');
  carve(g, 24, 29.8 + hy, 1.3, 1.3);

  // Always raging: glowing red eyes under thick brows
  rect(g, 17, 17 + hy, 5, 2.6, white);
  rect(g, 26, 17 + hy, 5, 2.6, white);
  rect(g, 19, 17.3 + hy, 2.6, 2.2, atk ? '#ff2b2b' : '#c0231a');
  rect(g, 26.4, 17.3 + hy, 2.6, 2.2, atk ? '#ff2b2b' : '#c0231a');
  line(g, atk ? 15.5 : 16.5, atk ? 14 : 15.5, 23, 18, dark, 2.2);
  line(g, atk ? 32.5 : 31.5, atk ? 14 : 15.5, 25, 18, dark, 2.2);

  // Steam blasting from the nostrils
  const puff = '#eef3ff';
  const sd = alt ? 1.5 : 0;
  blob(g, 16 - sd, 30 + hy, 2.6, 2.2, puff);
  blob(g, 32 + sd, 30 + hy, 2.6, 2.2, puff);
  if (atk) {
    blob(g, 11, 33, 3.4, 2.8, puff);
    blob(g, 37, 33, 3.4, 2.8, puff);
    blob(g, 7, 37, 2.6, 2, puff);
    blob(g, 41, 37, 2.6, 2, puff);
  }
  // Anger mark
  line(g, 34, 8 + hy, 38, 12 + hy, '#ff2b2b', 1.6);
  line(g, 38, 8 + hy, 34, 12 + hy, '#ff2b2b', 1.6);
}

function drawVolcano(g: Grid, pose: Pose): void {
  const rock = '#5b4338';
  const lava = '#ff6a1a';
  const glow = '#ffd23f';
  const atk = pose === 'attack';
  const alt = pose === 'idle1';
  const sh = alt ? 1 : 0;

  // Smoke rising from the crater
  if (!atk) {
    blob(g, 21, 8 - sh * 2, 4, 3, '#8d8a96');
    blob(g, 27, 5 - sh * 2, 3.4, 2.6, '#a9a6b3');
    blob(g, 23, 2 - sh * 2, 2.4, 1.8, '#c4c1cc');
  }

  // Eruption in the attack pose
  if (atk) {
    poly(g, [[19, 14], [29, 14], [37, 1], [11, 1]], lava);
    poly(g, [[21, 14], [27, 14], [32, 2], [16, 2]], glow);
    blob(g, 8, 6, 2.2, 2.2, lava);
    blob(g, 40, 8, 2.6, 2.6, lava);
    blob(g, 5, 14, 1.8, 1.8, glow);
    blob(g, 43, 15, 1.8, 1.8, glow);
  }

  // Mountain body with a darker right flank
  poly(g, [[2, 46], [14, 14], [34, 14], [46, 46]], rock);
  poly(g, [[34, 14], [46, 46], [32, 46]], darken(rock, 0.25));
  blob(g, 24, 46, 22, 3, darken(rock, 0.35));

  // Crater and lava pool
  blob(g, 24, 14, 11, 3.5, '#2a1a14');
  blob(g, 24, 14.5, 8.5, 2.2, atk ? glow : lava);

  // Lava streams that creep down the slopes
  line(g, 15, 16, 11 - sh, 30, lava, 2.2);
  line(g, 33, 16, 38 + sh, 28, lava, 2.2);
  blob(g, 11 - sh, 31, 1.8, 1.8, glow);
  blob(g, 38 + sh, 29, 1.8, 1.8, glow);

  // Angry face: glowing eyes under heavy brows
  rect(g, 17, 23, 5, 4, glow);
  rect(g, 26, 23, 5, 4, glow);
  rect(g, 19, 24, 2, 3, '#7a1a0a');
  rect(g, 28, 24, 2, 3, '#7a1a0a');
  line(g, 15, atk ? 19 : 20, 23, 24, '#1a0f0b', 2.4);
  line(g, 33, atk ? 19 : 20, 25, 24, '#1a0f0b', 2.4);

  // Molten mouth with jagged teeth
  if (atk) {
    rect(g, 16, 31, 16, 9, '#3a0a05');
    rect(g, 18, 34, 12, 5, glow);
    for (const x of [17, 21, 25, 29]) poly(g, [[x, 31], [x + 3, 31], [x + 1.5, 35]], '#f2e6d0');
  } else {
    rect(g, 17, 33, 14, 4, '#3a0a05');
    rect(g, 18, 35, 12, 2, lava);
    for (const x of [18, 22, 26]) poly(g, [[x, 33], [x + 3, 33], [x + 1.5, 36]], '#f2e6d0');
  }

  // Cracks glowing in the rock
  line(g, 8, 40, 14, 36, lava, 1);
  line(g, 36, 40, 41, 43, lava, 1);
  if (alt) blob(g, 24, 41, 3, 1.4, lava);
}

type V = [number, number];

interface Look {
  skin: string;
  cloth: string;
  sleeve: string;
  trim: string;
  pants: string;
  boots: string;
}

const mir24 = (pts: Array<[number, number]>): Array<[number, number]> => pts.map(([x, y]) => [48 - x, y]);

// Point at distance t along direction d from h, shifted w sideways.
const along = (h: V, d: V, t: number, w = 0): V => [h[0] + d[0] * t - d[1] * w, h[1] + d[1] * t + d[0] * w];

// Draws legs, torso and both arms. Returns the weapon hand and the direction the weapon points.
// `aim` overrides the weapon arm for class specials that hold the weapon a special way.
function body(g: Grid, pose: Pose, look: Look, oy = 0, mounted = false, aim?: { hand: V; dir: V }): { hand: V; dir: V } {
  const atk = pose === 'attack' || pose === 'special';
  const slash = pose === 'slash';
  const alt = pose === 'idle1';
  if (!mounted) {
    rect(g, 17, 36, 6, 8, look.pants);
    rect(g, 25, 36, 6, 8, look.pants);
    rect(g, 15.5, 43, 8, 3.5, look.boots);
    rect(g, 24.5, 43, 8, 3.5, look.boots);
  }
  rect(g, 15, 23 + oy, 18, 14, look.cloth);
  rect(g, 15, 34 + oy, 18, 2, look.trim);
  blob(g, 15, 25 + oy, 3, 3, look.sleeve);
  blob(g, 33, 25 + oy, 3, 3, look.sleeve);

  const left: V = atk ? [10, 29 + oy] : slash ? [10, 22 + oy] : [11, (alt ? 33 : 34) + oy];
  line(g, 15, 26 + oy, left[0], left[1], look.sleeve, 4.6);
  blob(g, left[0], left[1] + 1, 2.3, 2.3, look.skin);

  const hand: V = aim?.hand ?? (atk ? [37, 15 + oy] : slash ? [36, 30 + oy] : [38, (alt ? 33 : 34) + oy]);
  line(g, 33, 26 + oy, hand[0], hand[1], look.sleeve, 4.6);
  blob(g, hand[0], hand[1], 2.4, 2.4, look.skin);
  if (slash) swoosh(g, oy);
  return { hand, dir: aim?.dir ?? (atk ? [-0.65, 0.76] : slash ? [-0.96, -0.28] : [0.12, -0.99]) };
}

// Circular motion trail from angle a0 to a1 (degrees, 0 = right, 90 = down).
function arcTrail(g: Grid, cx: number, cy: number, r: number, a0: number, a1: number, c: string, th: number): void {
  let prev: V | null = null;
  for (let a = a0; a <= a1; a += 5) {
    const rad = (a * Math.PI) / 180;
    const p: V = [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
    if (prev) line(g, prev[0], prev[1], p[0], p[1], c, th);
    prev = p;
  }
}

// Trail on the right side, where a sideways slash came from.
function swoosh(g: Grid, oy: number): void {
  arcTrail(g, 24, 28 + oy, 19.5, -70, 25, '#eaf6ff', 1.8);
  arcTrail(g, 24, 28 + oy, 17, -70, 25, '#9fd4ff', 1);
}

// Short lines that show something being hit hard on the right, where the boss stands.
function impact(g: Grid, x: number, y: number, c = '#fff3b0'): void {
  line(g, x, y - 5, x + 4, y - 7, c, 1.2);
  line(g, x + 1, y, x + 6, y, c, 1.2);
  line(g, x, y + 5, x + 4, y + 7, c, 1.2);
}

function head(g: Grid, pose: Pose, skin: string, oy = 0): void {
  const atk = pose === 'attack' || pose === 'slash' || pose === 'special';
  rect(g, 21, 19 + oy, 6, 4, darken(skin, 0.15));
  blob(g, 24, 14 + oy, 6.5, 6.5, skin);
  rect(g, 20, 13 + oy, 2, 2, '#111');
  rect(g, 27, 13 + oy, 2, 2, '#111');
  if (atk) {
    line(g, 19, 11 + oy, 22.5, 13 + oy, '#2a1a14', 1.4);
    line(g, 29, 11 + oy, 25.5, 13 + oy, '#2a1a14', 1.4);
    rect(g, 22, 17.5 + oy, 4, 2, '#5a1020');
  } else {
    rect(g, 22, 18 + oy, 4, 1, '#7a3a30');
  }
}

type WeaponKind = 'katana' | 'broadsword' | 'gladius' | 'scimitar' | 'axe' | 'pilum' | 'lance';

function weapon(g: Grid, kind: WeaponKind, h: V, d: V): void {
  const gold = '#e5b93a';
  const P = (t: number, w = 0) => along(h, d, t, w);
  const seg = (t0: number, t1: number, c: string, th: number) => {
    const a = P(t0);
    const b = P(t1);
    line(g, a[0], a[1], b[0], b[1], c, th);
  };
  const guard = (t: number, half: number) => {
    const a = P(t, -half);
    const b = P(t, half);
    line(g, a[0], a[1], b[0], b[1], gold, 1.6);
  };

  if (kind === 'axe') {
    seg(-5, 24, '#6b4a2b', 1.9);
    for (const s of [-1, 1]) poly(g, [P(14, s), P(12, s * 7), P(20, s * 7.5), P(22, s)], '#b9c3d6');
    return;
  }
  if (kind === 'pilum') {
    seg(-14, 7, '#6b4a2b', 1.5);
    seg(7, 11, '#9aa5b8', 0.9);
    poly(g, [P(10.5, -1.8), P(15, 0), P(10.5, 1.8)], '#dfe6f5');
    return;
  }
  if (kind === 'lance') {
    seg(-18, 12, '#c9a06a', 2.2);
    poly(g, [P(1, -2.6), P(6, -0.9), P(6, 0.9), P(1, 2.6)], '#9aa5b8');
    poly(g, [P(11, -1.6), P(16, 0), P(11, 1.6)], '#dfe6f5');
    poly(g, [P(6, -1), P(9, -5), P(4, -4)], '#c0231a');
    return;
  }
  seg(-4, 1.5, '#4a3320', 1.8);
  if (kind === 'katana') {
    const t = P(2);
    blob(g, t[0], t[1], 1.6, 1.6, gold);
    seg(2, 25, '#e8eef8', 1.3);
  } else if (kind === 'broadsword') {
    guard(1.5, 3.8);
    seg(2, 25, '#dfe6f5', 2.6);
    seg(3, 22, '#9aa5b8', 1);
  } else if (kind === 'gladius') {
    guard(1.5, 2.6);
    seg(2, 17, '#dfe6f5', 2.6);
  } else {
    guard(1.5, 2.8);
    let prev = P(2);
    for (let t = 4; t <= 24; t += 2) {
      const next = P(t, 3 * Math.sin((Math.PI * (t - 2)) / 22));
      line(g, prev[0], prev[1], next[0], next[1], '#e8eef8', 2);
      prev = next;
    }
  }
}

// Special: Samurai Slash, a sweeping cut that leaves a long red-and-white slash mark across the screen.
function drawSamurai(g: Grid, pose: Pose): void {
  const navy = '#2b2f45';
  const gold = '#e5b93a';
  const red = '#a8242c';
  const sp = pose === 'special';
  const aim = sp ? { hand: [36, 30] as V, dir: [-0.96, -0.28] as V } : undefined;
  const { hand, dir } = body(g, pose, { skin: '#f0c8a0', cloth: red, sleeve: navy, trim: gold, pants: navy, boots: navy }, 0, false, aim);
  rect(g, 8, 22, 8, 6, navy);
  rect(g, 32, 22, 8, 6, navy);
  rect(g, 8, 25, 8, 1, red);
  rect(g, 32, 25, 8, 1, red);
  rect(g, 16, 28, 16, 1, gold);
  rect(g, 16, 31, 16, 1, gold);
  const flare: Array<[number, number]> = [[16, 12], [13, 21], [18, 19]];
  poly(g, flare, navy);
  poly(g, mir24(flare), navy);
  head(g, pose, '#f0c8a0');
  blob(g, 24, 9, 8, 5, navy);
  rect(g, 15, 11, 18, 2, navy);
  const horn: Array<[number, number]> = [[23, 6], [16, -1], [20, 6]];
  poly(g, horn, gold);
  poly(g, mir24(horn), gold);
  blob(g, 24, 8, 1.6, 1.6, gold);
  weapon(g, 'katana', hand, dir);
  if (sp) {
    line(g, 46, 3, 30, 44, '#ffffff', 2.6);
    line(g, 46.5, 4, 31, 44, '#ff3b4a', 1);
    arcTrail(g, 24, 28, 21, -80, 40, '#ffd6dc', 1.4);
  }
}

// Special: Shield Bash, the shield shoved forward to the right with the sword held high.
function drawKnight(g: Grid, pose: Pose): void {
  const steel = '#b8c1d3';
  const sp = pose === 'special';
  const aim = sp ? { hand: [40, 18] as V, dir: [0.12, -0.99] as V } : undefined;
  const { hand, dir } = body(g, pose, { skin: '#f0c8a0', cloth: steel, sleeve: '#8b94a8', trim: '#e5b93a', pants: '#6b7385', boots: '#6b7385' }, 0, false, aim);
  rect(g, 23, 25, 2, 9, '#c0231a');
  rect(g, 20, 28, 8, 2, '#c0231a');
  head(g, pose, '#f0c8a0');
  rect(g, 17, 6, 14, 15, steel);
  blob(g, 24, 7, 7.5, 3, steel);
  rect(g, 19, 13, 10, 2, '#12141f');
  for (const x of [21, 23, 25, 27]) put(g, x, 17, '#12141f');
  poly(g, [[24, 6], [27, -2], [34, 3], [28, 8]], '#c0231a');
  weapon(g, 'broadsword', hand, dir);
  const sx = sp ? 22 : 0;
  const sy = pose === 'attack' ? -2 : 0;
  poly(g, [[1 + sx, 21 + sy], [14 + sx, 21 + sy], [14 + sx, 31 + sy], [7.5 + sx, 42 + sy], [1 + sx, 31 + sy]], '#2f5fc0');
  rect(g, 7 + sx, 23 + sy, 2, 15, '#ffffff');
  rect(g, 3 + sx, 27 + sy, 10, 2, '#ffffff');
  if (sp) impact(g, 39, 31);
}

// Special: Spear Attack, a pilum thrust forward toward the boss.
function drawRoman(g: Grid, pose: Pose): void {
  const red = '#b3282d';
  const gold = '#e5b93a';
  const bronze = '#c58b3a';
  const sp = pose === 'special';
  const aim = sp ? { hand: [35, 27] as V, dir: [0.94, -0.34] as V } : undefined;
  const { hand, dir } = body(g, pose, { skin: '#e6b98f', cloth: red, sleeve: red, trim: gold, pants: '#8b5a2b', boots: '#6b4a2b' }, 0, false, aim);
  for (const y of [24, 27, 30]) rect(g, 15, y, 18, 2, '#b9c0cc');
  for (let x = 15; x < 32; x += 3) rect(g, x, 36, 2, 5, '#8b5a2b');
  head(g, pose, '#e6b98f');
  blob(g, 24, 9, 7.5, 5, bronze);
  rect(g, 16, 10, 16, 2, bronze);
  rect(g, 17, 12, 3, 7, bronze);
  rect(g, 28, 12, 3, 7, bronze);
  poly(g, [[14, 8], [24, 0], [34, 8], [24, 5]], red);
  // Scutum shield
  const sy = pose === 'attack' ? -2 : 0;
  rect(g, 2, 20 + sy, 12, 22, red);
  rect(g, 2, 20 + sy, 12, 1, gold);
  rect(g, 2, 41 + sy, 12, 1, gold);
  rect(g, 2, 20 + sy, 1, 22, gold);
  rect(g, 13, 20 + sy, 1, 22, gold);
  blob(g, 8, 31 + sy, 2.4, 2.4, gold);
  line(g, 8, 31 + sy, 4, 25 + sy, gold, 1.2);
  line(g, 8, 31 + sy, 12, 25 + sy, gold, 1.2);
  weapon(g, sp ? 'pilum' : 'gladius', hand, dir);
  if (sp) {
    for (const dy of [-3, 0, 3]) line(g, 14, 33 + dy, 20, 31 + dy, '#fff3b0', 0.8);
  }
}

// Special: Whirlwind, the scimitar spun in a full circle around the warrior.
function drawPersian(g: Grid, pose: Pose): void {
  const gold = '#e5b93a';
  const mail = '#8d96a8';
  const sp = pose === 'special';
  const aim = sp ? { hand: [38, 22] as V, dir: [0.28, 0.96] as V } : undefined;
  const { hand, dir } = body(g, pose, { skin: '#c99668', cloth: '#1f8a8a', sleeve: '#1f8a8a', trim: gold, pants: '#7a2f6b', boots: '#4a3320' }, 0, false, aim);
  rect(g, 15, 23, 18, 2, gold);
  rect(g, 23, 25, 2, 10, gold);
  blob(g, 24, 15, 8.2, 8.2, mail);
  for (let y = 9; y < 23; y += 2) for (let x = 17 + (y % 4 === 1 ? 1 : 0); x < 32; x += 2) if (g[Math.round(y * S) * N + Math.round(x * S)] === mail) put(g, x, y, darken(mail, 0.3));
  head(g, pose, '#c99668');
  blob(g, 24, 19.5, 4.6, 3, '#1a1a1a');
  rect(g, 21, 17, 6, 1, '#1a1a1a');
  poly(g, [[17, 9], [24, -1], [31, 9]], '#c8d0de');
  rect(g, 17, 8, 14, 2, gold);
  blob(g, 24, 0.5, 1.2, 1.2, gold);
  const sy = pose === 'attack' ? -2 : 0;
  blob(g, 7, 31 + sy, 7.6, 7.6, gold);
  blob(g, 7, 31 + sy, 6.4, 6.4, '#c0392b');
  blob(g, 7, 31 + sy, 2.5, 2.5, gold);
  weapon(g, 'scimitar', hand, dir);
  if (sp) {
    arcTrail(g, 24, 28, 21, 0, 360, '#b8fff4', 1.4);
    arcTrail(g, 24, 28, 17.5, 30, 300, '#e9fffb', 0.9);
  }
}

// Special: Lance Charge, the horse rears while the rider levels a lance at the boss.
function drawKhan(g: Grid, pose: Pose): void {
  const horse = '#7a4a2a';
  const maneC = '#2a1a14';
  const sp = pose === 'special';
  const rear = pose === 'attack' || sp;
  const alt = pose === 'idle1';

  // Horse faces right, toward the boss: tail, back legs, body, neck, head and front legs
  line(g, 7, 37, 2, 44, maneC, 2.4);
  rect(g, 14, 42, 3, 5, darken(horse, 0.2));
  rect(g, 9, 42 + (alt ? -1.5 : 0), 3, 5 + (alt ? 1.5 : 0), darken(horse, 0.2));
  blob(g, 24, 39, 16, 6, horse);
  blob(g, 12, 38, 6, 6, horse);
  poly(g, [[36, 36], [42, 24], [36, 22], [31, 32]], horse);
  blob(g, 41.5, 23, 3.4, 4.4, horse);
  put(g, 42, 22, '#111');
  poly(g, [[41, 19], [39, 16], [38, 20]], horse);
  line(g, 36, 22, 32, 31, maneC, 2);
  if (rear) {
    line(g, 36, 40, 41, 34, horse, 3.2);
    line(g, 31, 41, 35, 35, horse, 3.2);
    blob(g, 42, 33, 1.8, 1.8, maneC);
    blob(g, 36, 34, 1.8, 1.8, maneC);
  } else {
    rect(g, 34, 42 - (alt ? 2 : 0), 3, 5 + (alt ? 2 : 0), horse);
    rect(g, 29, 42, 3, 5, horse);
    rect(g, 34, 45, 3, 2, maneC);
    rect(g, 29, 45, 3, 2, maneC);
  }
  rect(g, 18, 33, 12, 3, '#b3282d');

  // Rider in lamellar armour with a fur-trimmed hat
  const oy = -6;
  const aim = sp ? { hand: [33, 18] as V, dir: [0.97, -0.26] as V } : undefined;
  const { hand, dir } = body(g, pose, { skin: '#d9a273', cloth: '#7a5230', sleeve: '#2f6fb5', trim: '#e5b93a', pants: '#2f6fb5', boots: '#4a3320' }, oy, true, aim);
  for (const y of [19, 22, 25, 28]) rect(g, 15, y, 18, 1, darken('#7a5230', 0.3));
  head(g, pose, '#d9a273', oy);
  line(g, 21, 11, 19.5, 14.5, '#1a1a1a', 1.2);
  line(g, 27, 11, 28.5, 14.5, '#1a1a1a', 1.2);
  blob(g, 24, 14, 1.4, 2.4, '#1a1a1a');
  blob(g, 24, 2.5, 7, 4, '#b3282d');
  blob(g, 24, 6, 8.6, 2.4, '#4a3a2a');
  blob(g, 24, -1, 1.6, 1.6, '#e5b93a');
  weapon(g, sp ? 'lance' : 'scimitar', hand, dir);
  if (sp) {
    blob(g, 4, 45, 3, 1.8, '#c9b79a');
    blob(g, 9, 46, 2.2, 1.4, '#c9b79a');
  }
}

// Special: Crushing Blow, the axe brought straight down so hard the ground cracks.
function drawBarbarian(g: Grid, pose: Pose): void {
  const skin = '#d9a273';
  const hair = '#c4501a';
  const fur = '#8a6a45';
  const sp = pose === 'special';
  const aim = sp ? { hand: [34, 20] as V, dir: [0.2, 0.98] as V } : undefined;
  if (sp) {
    line(g, 38, 46, 31, 41, '#3a2a1a', 1.2);
    line(g, 38, 46, 46, 41, '#3a2a1a', 1.2);
    line(g, 38, 46, 44, 47, '#3a2a1a', 1.2);
    for (const [x, y] of [[30, 38], [45, 37], [42, 34], [33, 35]] as V[]) blob(g, x, y, 1.3, 1.3, '#8a7a66');
  }
  const { hand, dir } = body(g, pose, { skin, cloth: skin, sleeve: skin, trim: '#5a3a22', pants: '#6b4a2b', boots: '#5a3a22' }, 0, false, aim);
  blob(g, 20, 28, 3.6, 2.6, lighten(skin, 0.18));
  blob(g, 28, 28, 3.6, 2.6, lighten(skin, 0.18));
  line(g, 24, 25, 24, 33, darken(skin, 0.25), 1);
  rect(g, 18, 31, 3, 1, darken(skin, 0.25));
  rect(g, 27, 31, 3, 1, darken(skin, 0.25));
  rect(g, 16, 36, 16, 6, '#6b4a2b');
  rect(g, 16, 36, 16, 2, '#c9b79a');
  blob(g, 13, 22, 6.5, 3.6, fur);
  for (const x of [8, 11, 14, 17]) poly(g, [[x, 24], [x + 1.5, 28], [x + 3, 24]], fur);
  blob(g, 24, 15, 8.5, 9, hair);
  head(g, pose, skin);
  blob(g, 24, 7.5, 7.5, 3, hair);
  blob(g, 24, 19.5, 5, 3.6, hair);
  rect(g, 19, 15, 2, 1, '#c0231a');
  rect(g, 27, 15, 2, 1, '#c0231a');
  weapon(g, 'axe', hand, dir);
  if (sp) impact(g, 42, 40, '#ffd23f');
}

const BOSS_DRAW: Record<string, (g: Grid, pose: Pose) => void> = {
  'raging-bull': drawBull,
  'angry-triathlete': drawTriathlete,
  robot: drawRobot,
  hydra: drawHydra,
  dragon: drawDragon,
  'king-tornado': drawKing,
  'volcano-head': drawVolcano,
};

const AVATAR_DRAW: Record<string, (g: Grid, pose: Pose) => void> = {
  samurai: drawSamurai,
  knight: drawKnight,
  roman: drawRoman,
  persian: drawPersian,
  khan: drawKhan,
  barbarian: drawBarbarian,
};

const DRAW = { ...BOSS_DRAW, ...AVATAR_DRAW };

export const SPRITE_IDS = Object.keys(BOSS_DRAW);
export const AVATAR_SPRITE_IDS = Object.keys(AVATAR_DRAW);

const cache = new Map<string, Pixels>();

// Returns RGBA pixels for a boss pose; `tint` washes it toward white for the hit flash.
export function renderSprite(id: string, pose: Pose, tint = false): Pixels {
  const key = `${id}:${pose}:${tint}`;
  let pixels = cache.get(key);
  if (!pixels) {
    if (tint) {
      pixels = renderSprite(id, pose).slice();
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] === 0) continue;
        for (let k = 0; k < 3; k++) pixels[i + k] += (255 - pixels[i + k]) * 0.7;
      }
    } else {
      const g = newGrid();
      DRAW[id]?.(g, pose);
      pixels = finish(g);
    }
    cache.set(key, pixels);
  }
  return pixels;
}
