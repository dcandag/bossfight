import { avatarMoves, type AvatarMove } from './config';
import { AVATAR_SPRITE_IDS, SPRITE_IDS, SPRITE_SIZE, renderSprite, type Pose } from './sprites';

const FRAME_MS = 450;
const ATTACK_MS = 500;
const HIT_MS = 150;
const SPAWN_MS = 400;
const AVATAR_STRIKE_MS = 450;
const AVATAR_DEATH_MS = 1800;
const POSES: Pose[] = ['idle0', 'idle1', 'attack'];
const AVATAR_POSES: Pose[] = ['idle0', 'idle1', 'attack', 'slash', 'special'];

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

function warmAvatar(id: string): void {
  const jobs = AVATAR_POSES.flatMap((pose) => [() => renderSprite(id, pose), () => renderSprite(id, pose, true)]);
  const next = () => {
    jobs.shift()?.();
    if (jobs.length > 0) window.setTimeout(next, 0);
  };
  window.setTimeout(next, 0);
}

// Paints a small preview of an avatar into the given canvas, one avatar per tick so the page stays responsive.
export function drawAvatarThumbs(canvases: Map<string, HTMLCanvasElement>): void {
  const ids = AVATAR_SPRITE_IDS.filter((id) => canvases.has(id));
  const next = () => {
    const id = ids.shift();
    if (!id) return;
    const target = canvases.get(id)!;
    const full = document.createElement('canvas');
    full.width = SPRITE_SIZE;
    full.height = SPRITE_SIZE;
    full.getContext('2d')!.putImageData(new ImageData(renderSprite(id, 'idle0'), SPRITE_SIZE, SPRITE_SIZE), 0, 0);
    const ctx = target.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, 0, 0, target.width, target.height);
    window.setTimeout(next, 0);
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

// Draws the player's avatar: idle frames, a rotating set of attack moves (Slash, Jump Attack, class special),
// a hurt flash, and a fall-down death that lasts until the player is revived.
// Each move has its own sprite pose; its CSS animation is keyed by data-move and data-avatar on the wrapper.
export class AvatarView {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly wrap: HTMLElement;
  private avatarId = '';
  private idle: 0 | 1 = 0;
  private holdUntil = 0;
  private holdPose: Pose = 'attack';
  private moveIndex = 0;
  private dead = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    this.ctx = canvas.getContext('2d')!;
    this.wrap = canvas.parentElement!;
    window.setInterval(() => this.tick(), FRAME_MS);
  }

  setAvatar(id: string): void {
    if (id === this.avatarId) return;
    this.avatarId = id;
    this.idle = 0;
    this.holdUntil = 0;
    this.moveIndex = 0;
    this.canvas.dataset.avatar = id;
    this.wrap.dataset.avatar = id;
    this.redraw();
    flag(this.wrap, 'spawn', SPAWN_MS);
    warmAvatar(id);
  }

  // Plays the next move in the combo and returns it, or null while the avatar is down.
  strike(): AvatarMove | null {
    if (this.dead) return null;
    const moves = avatarMoves(this.avatarId);
    const move = moves[this.moveIndex % moves.length];
    this.moveIndex = (this.moveIndex + 1) % moves.length;
    this.holdUntil = performance.now() + AVATAR_STRIKE_MS;
    this.holdPose = move.pose;
    this.draw(move.pose, false);
    this.wrap.dataset.move = move.id;
    flag(this.wrap, 'strike', AVATAR_STRIKE_MS);
    window.setTimeout(() => this.redraw(), AVATAR_STRIKE_MS + 20);
    return move;
  }

  hurt(): void {
    if (this.dead) return;
    flag(this.canvas, 'hurt', 220);
    if (prefersReducedMotion() || performance.now() < this.holdUntil) return;
    this.draw(this.idle === 0 ? 'idle0' : 'idle1', true);
    window.setTimeout(() => this.redraw(), HIT_MS);
  }

  // Falls down and stays down for a moment, then gets back up (the player respawns at once in the game state).
  die(): void {
    if (this.dead) return;
    this.dead = true;
    this.holdUntil = 0;
    this.wrap.classList.remove('strike', 'spawn');
    this.wrap.classList.add('dead');
    this.canvas.classList.add('dead');
    this.draw('idle1', false);
    window.setTimeout(() => {
      this.dead = false;
      this.wrap.classList.remove('dead');
      this.canvas.classList.remove('dead');
      this.redraw();
      flag(this.wrap, 'spawn', SPAWN_MS);
    }, AVATAR_DEATH_MS);
  }

  private tick(): void {
    if (this.dead || prefersReducedMotion() || performance.now() < this.holdUntil) return;
    this.idle = this.idle === 0 ? 1 : 0;
    this.redraw();
  }

  private redraw(): void {
    if (performance.now() < this.holdUntil) this.draw(this.holdPose, false);
    else this.draw(this.idle === 0 ? 'idle0' : 'idle1', false);
  }

  private draw(pose: Pose, tint: boolean): void {
    const pixels = renderSprite(this.avatarId, pose, tint);
    this.ctx.putImageData(new ImageData(pixels, SPRITE_SIZE, SPRITE_SIZE), 0, 0);
  }
}
