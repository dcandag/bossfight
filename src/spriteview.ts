import { SPRITE_IDS, SPRITE_SIZE, renderSprite, type Pose } from './sprites';

const FRAME_MS = 450;
const ATTACK_MS = 500;
const HIT_MS = 150;
const SPAWN_MS = 400;
const POSES: Pose[] = ['idle0', 'idle1', 'attack'];

// Rendering a 512x512 pose is slow, so every pose is prepared in the background, one per tick.
function warmUp(first: string): void {
  const ids = [first, ...SPRITE_IDS.filter((id) => id !== first)];
  const jobs = ids.flatMap((id) => POSES.flatMap((pose) => [() => renderSprite(id, pose), () => renderSprite(id, pose, true)]));
  const next = () => {
    jobs.shift()?.();
    if (jobs.length > 0) window.setTimeout(next, 0);
  };
  window.setTimeout(next, 0);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function flag(el: HTMLElement, cls: string, ms: number): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  window.setTimeout(() => el.classList.remove(cls), ms);
}

// Draws the boss on a canvas: idle frames, a hit flash, and an attack pose.
// The canvas sits in a wrapper; the wrapper gets idle/spawn/attack CSS animations
// and the canvas gets the hit animation, so their transforms combine.
export class SpriteView {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly wrap: HTMLElement;
  private bossId = '';
  private idle: 0 | 1 = 0;
  private holdUntil = 0;
  private warmed = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    this.ctx = canvas.getContext('2d')!;
    this.wrap = canvas.parentElement!;
    window.setInterval(() => this.tick(), FRAME_MS);
  }

  setBoss(id: string): void {
    if (id === this.bossId) return;
    this.bossId = id;
    this.idle = 0;
    this.holdUntil = 0;
    this.canvas.dataset.boss = id;
    this.wrap.dataset.boss = id;
    this.redraw();
    flag(this.wrap, 'spawn', SPAWN_MS);
    if (!this.warmed) {
      this.warmed = true;
      warmUp(id);
    }
  }

  hit(): void {
    flag(this.canvas, 'hit', 220);
    if (prefersReducedMotion() || performance.now() < this.holdUntil) return;
    this.draw(this.idle === 0 ? 'idle0' : 'idle1', true);
    window.setTimeout(() => this.redraw(), HIT_MS);
  }

  attack(): void {
    this.holdUntil = performance.now() + ATTACK_MS;
    this.draw('attack', false);
    flag(this.wrap, 'attack', ATTACK_MS);
    window.setTimeout(() => this.redraw(), ATTACK_MS);
  }

  private tick(): void {
    if (prefersReducedMotion() || performance.now() < this.holdUntil) return;
    this.idle = this.idle === 0 ? 1 : 0;
    this.redraw();
  }

  private redraw(): void {
    if (performance.now() < this.holdUntil) this.draw('attack', false);
    else this.draw(this.idle === 0 ? 'idle0' : 'idle1', false);
  }

  private draw(pose: Pose, tint: boolean): void {
    const pixels = renderSprite(this.bossId, pose, tint);
    this.ctx.putImageData(new ImageData(pixels, SPRITE_SIZE, SPRITE_SIZE), 0, 0);
  }
}
