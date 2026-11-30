import { describe, expect, it } from 'vitest';
import { BOSSES, AVATARS } from '../src/config';
import { AVATAR_SPRITE_IDS, SPRITE_IDS, SPRITE_SIZE, renderSprite, type Pose } from '../src/sprites';

const POSES: Pose[] = ['idle0', 'idle1', 'attack'];

function opaque(pixels: Uint8ClampedArray): number {
  let n = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) n++;
  return n;
}

function differs(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  return a.some((v, i) => v !== b[i]);
}

describe('sprites', () => {
  it('renders every boss in every pose at 512x512 with real content', () => {
    expect(SPRITE_SIZE).toBe(512);
    for (const boss of BOSSES) {
      for (const pose of POSES) {
        const pixels = renderSprite(boss.id, pose);
        expect(pixels.length).toBe(SPRITE_SIZE * SPRITE_SIZE * 4);
        expect(opaque(pixels)).toBeGreaterThan(SPRITE_SIZE * SPRITE_SIZE * 0.1);
      }
    }
  });

  it('poses differ from each other so the animation is visible', () => {
    for (const boss of BOSSES) {
      const [a, b, atk] = POSES.map((p) => renderSprite(boss.id, p));
      expect(differs(a, b)).toBe(true);
      expect(differs(a, atk)).toBe(true);
    }
  });

  it('the hit flash is a lighter version with the same silhouette', () => {
    for (const boss of BOSSES) {
      const normal = renderSprite(boss.id, 'idle0');
      const tinted = renderSprite(boss.id, 'idle0', true);
      expect(opaque(tinted)).toBe(opaque(normal));
      expect(tinted[0] + tinted[1] + tinted[2]).toBeGreaterThanOrEqual(normal[0] + normal[1] + normal[2]);
    }
  });

  it('every boss and avatar in the config has a sprite', () => {
    expect([...SPRITE_IDS].sort()).toEqual(BOSSES.map((b) => b.id).sort());
    expect([...AVATAR_SPRITE_IDS].sort()).toEqual(AVATARS.map((a) => a.id).sort());
  });
});

describe('avatar sprites', () => {
  const AVATAR_POSES: Pose[] = [...POSES, 'slash', 'special'];

  it('renders every avatar in every pose, including slash and special, at 512x512 with real content', () => {
    for (const avatar of AVATARS) {
      for (const pose of AVATAR_POSES) {
        const pixels = renderSprite(avatar.id, pose);
        expect(pixels.length).toBe(SPRITE_SIZE * SPRITE_SIZE * 4);
        expect(opaque(pixels)).toBeGreaterThan(SPRITE_SIZE * SPRITE_SIZE * 0.08);
      }
    }
  });

  it('each avatar animates: idle frames and all three attack poses differ from each other', () => {
    for (const avatar of AVATARS) {
      const [a, b, atk, slash, special] = AVATAR_POSES.map((p) => renderSprite(avatar.id, p));
      expect(differs(a, b)).toBe(true);
      for (const [x, y] of [[a, atk], [a, slash], [a, special], [atk, slash], [atk, special], [slash, special]]) {
        expect(differs(x, y), avatar.id).toBe(true);
      }
    }
  });

  it('every avatar looks different from every other avatar', () => {
    const idle = AVATARS.map((a) => renderSprite(a.id, 'idle0'));
    for (let i = 0; i < idle.length; i++) {
      for (let j = i + 1; j < idle.length; j++) expect(differs(idle[i], idle[j])).toBe(true);
    }
  });
});

describe('volcano head sprite', () => {
  it('is not the same picture as any other boss', () => {
    const volcano = renderSprite('volcano-head', 'idle0');
    for (const boss of BOSSES.filter((b) => b.id !== 'volcano-head')) {
      expect(differs(volcano, renderSprite(boss.id, 'idle0'))).toBe(true);
    }
  });
});
