import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/config';
import { SPRITE_SIZE, renderSprite, type Pose } from '../src/sprites';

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
});
