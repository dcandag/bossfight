// Procedural 512x512 sprites. Shapes are described in a 48x48 design space and scaled up,
// then a bevel pass (light top-left, dark bottom-right) and an outline are applied.
export const SPRITE_SIZE = 512;

export type Pose = 'idle0' | 'idle1' | 'attack';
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

const DRAW: Record<string, (g: Grid, pose: Pose) => void> = {
  robot: drawRobot,
  hydra: drawHydra,
  dragon: drawDragon,
  'king-tornado': drawKing,
};

export const SPRITE_IDS = Object.keys(DRAW);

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
