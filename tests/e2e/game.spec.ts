import { CONFIG } from '../../src/config';
import { Decimal, expect, makeState, open, seedSave, test, text } from './helpers';

test.describe('fight', () => {
  test('a new game starts at level 1 with a boss and no money', async ({ page }) => {
    await open(page);
    expect(await text(page, 'level')).toBe('1');
    expect(await text(page, 'money')).toBe('0');
    await expect(page.getByTestId('boss-name')).toContainText('Level 1');
    await expect(page.getByTestId('attack-info')).toContainText('Attacks every');
  });

  test('defeating a boss pays money and raises the level', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.hp = new Decimal(1))));
    await open(page);
    await page.getByTestId('boss').click();
    expect(await text(page, 'money')).toBe('10');
    expect(await text(page, 'level')).toBe('2');
    expect(await text(page, 'best-level')).toBe('2');
  });

  test('losing all HP drops one level and keeps money', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.level = 5;
        s.bestLevel = 5;
        s.money = new Decimal(77);
        s.boss.id = 'dragon';
        s.boss.turn = 4;
        s.boss.maxHp = s.boss.hp = new Decimal(1e12);
        s.hp = new Decimal(0.5);
      }),
    );
    await open(page);
    await page.getByTestId('boss').click();
    expect(await text(page, 'level')).toBe('4');
    expect(await text(page, 'money')).toBe('77');
  });

  test('clicks above 10 per second are ignored', async ({ page }) => {
    // Frozen clock: all 11 clicks land in the same instant, so timing noise cannot move the 1 second window.
    await page.addInitScript(() => {
      performance.now = () => 5000;
    });
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1000))));
    await open(page);
    await page.evaluate(() => {
      const boss = document.querySelector<HTMLButtonElement>('#boss')!;
      for (let i = 0; i < 11; i++) boss.click();
    });
    // Robot hits every 3rd click: 10 counted clicks leave 2 clicks until the next hit.
    await expect(page.getByTestId('attack-info')).toContainText('next hit in 2 clicks');
  });

  test('reduced motion turns off floating numbers and flashes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1000))));
    await open(page);
    await page.getByTestId('boss').click();
    await expect(page.locator('.float')).toHaveCount(0);
    await expect(page.locator('#boss.hit-flash')).toHaveCount(0);
  });

  test('normal motion shows a floating damage number', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1000))));
    await open(page);
    await page.getByTestId('boss').click();
    await expect(page.locator('.float').first()).toBeVisible();
  });
});

test.describe('sprites', () => {
  const dataUrl = (page: import('@playwright/test').Page) =>
    page.getByTestId('boss-sprite').evaluate((c) => (c as HTMLCanvasElement).toDataURL());

  test('the boss is drawn as a 512x512 sprite with painted pixels', async ({ page }) => {
    await open(page);
    const info = await page.getByTestId('boss-sprite').evaluate((c) => {
      const canvas = c as HTMLCanvasElement;
      const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
      let painted = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) painted++;
      return { w: canvas.width, h: canvas.height, painted };
    });
    expect(info.w).toBe(512);
    expect(info.h).toBe(512);
    expect(info.painted).toBeGreaterThan(20_000);
  });

  test('the idle sprite animates', async ({ page }) => {
    await open(page);
    const first = await dataUrl(page);
    await expect.poll(() => dataUrl(page), { timeout: 3000 }).not.toBe(first);
  });

  test('with reduced motion the idle sprite stays still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const first = await dataUrl(page);
    await page.waitForTimeout(1200);
    expect(await dataUrl(page)).toBe(first);
  });

  test('hitting the boss plays its hit reaction', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1000))));
    await open(page);
    // The class lasts only 220 ms, so record it instead of polling for it.
    await page.getByTestId('boss-sprite').evaluate((c) => {
      const w = window as unknown as { __sawHit: boolean };
      w.__sawHit = false;
      new MutationObserver(() => {
        if (c.classList.contains('hit')) w.__sawHit = true;
      }).observe(c, { attributes: true, attributeFilter: ['class'] });
    });
    await page.getByTestId('boss').click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __sawHit: boolean }).__sawHit)).toBe(true);
  });

  test('the boss plays its attack animation when it counter-attacks', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.boss.maxHp = s.boss.hp = new Decimal(1000);
        s.boss.turn = 2;
      }),
    );
    await open(page);
    await page.getByTestId('boss').click();
    await expect(page.locator('.sprite-wrap')).toHaveClass(/attack/);
  });

  test('a new boss has its own sprite', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.hp = new Decimal(1))));
    await open(page);
    await expect(page.getByTestId('boss-sprite')).toHaveAttribute('data-boss', 'robot');
    await page.getByTestId('boss').click();
    await expect(page.getByTestId('boss-sprite')).not.toHaveAttribute('data-boss', 'robot');
  });
});

test.describe('volcano head', () => {
  test('appears with its own name, attack rhythm and sprite', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.id = 'volcano-head')));
    await open(page);
    await expect(page.getByTestId('boss-name')).toContainText('Volcano Head');
    await expect(page.getByTestId('attack-info')).toContainText('Attacks every 4 clicks');
    await expect(page.getByTestId('boss-sprite')).toHaveAttribute('data-boss', 'volcano-head');
    const painted = await page.getByTestId('boss-sprite').evaluate((c) => {
      const canvas = c as HTMLCanvasElement;
      const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
      return n;
    });
    expect(painted).toBeGreaterThan(20_000);
  });

  test('plays its eruption when it counter-attacks on the 4th click', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.boss.id = 'volcano-head';
        s.boss.maxHp = s.boss.hp = new Decimal(1e12);
        s.boss.turn = 3;
      }),
    );
    await open(page);
    await page.getByTestId('boss').click();
    await expect(page.locator('.sprite-wrap')).toHaveClass(/attack/);
    await expect(page.locator('.sprite-wrap')).toHaveCSS('animation-name', 'erupt');
  });
});

test.describe('avatars', () => {
  const AVATAR_IDS = ['samurai', 'knight', 'roman', 'persian', 'khan', 'barbarian'];

  test('the six avatars can be chosen, and the choice is shown and saved', async ({ page }) => {
    await open(page);
    for (const id of AVATAR_IDS) await expect(page.getByTestId(`avatar-${id}`)).toBeVisible();
    await expect(page.locator('.avatar-choice')).toHaveCount(6);
    await expect(page.getByTestId('avatar-knight')).toHaveAttribute('aria-pressed', 'true');

    await page.getByTestId('avatar-samurai').click();
    await expect(page.getByTestId('avatar-samurai')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('avatar-knight')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('avatar-sprite')).toHaveAttribute('data-avatar', 'samurai');

    await page.reload();
    await expect(page.getByTestId('boss')).toBeVisible();
    await expect(page.getByTestId('avatar-sprite')).toHaveAttribute('data-avatar', 'samurai');
    await expect(page.getByTestId('avatar-samurai')).toHaveAttribute('aria-pressed', 'true');
  });

  test('every avatar is drawn as a 512x512 sprite with painted pixels', async ({ page }) => {
    for (const id of AVATAR_IDS) {
      await seedSave(page, makeState((s) => (s.settings.avatar = id)));
      await open(page);
      const info = await page.getByTestId('avatar-sprite').evaluate((c) => {
        const canvas = c as HTMLCanvasElement;
        const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
        let painted = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) painted++;
        return { w: canvas.width, painted };
      });
      expect(info.w).toBe(512);
      expect(info.painted, id).toBeGreaterThan(15_000);
      await page.evaluate(() => window.localStorage.clear());
    }
  });

  // Clicks the boss and, in the same tick, reads which move started and its CSS animation (it lasts under half a second).
  const strike = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      document.querySelector<HTMLButtonElement>('#boss')!.click();
      const wrap = document.querySelector<HTMLElement>('#avatar-wrap')!;
      return {
        move: wrap.dataset.move ?? '',
        animation: wrap.classList.contains('strike') ? getComputedStyle(wrap).animationName : 'none',
      };
    });

  test('clicking rotates through Slash, Jump Attack and the special, each with its own animation', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1e12))));
    await open(page);
    const combo = [];
    for (let i = 0; i < 4; i++) {
      combo.push(await strike(page));
      await page.waitForTimeout(150);
    }
    expect(combo.map((c) => c.move)).toEqual(['slash', 'jump', 'special', 'slash']);
    expect(new Set(combo.slice(0, 3).map((c) => c.animation)).size).toBe(3);
    expect(combo.every((c) => c.animation !== 'none')).toBe(true);
  });

  test('each class has its own special move with its own name and animation', async ({ page }) => {
    const SPECIALS: Record<string, string> = {
      samurai: 'Samurai Slash',
      knight: 'Shield Bash',
      roman: 'Spear Attack',
      persian: 'Whirlwind',
      khan: 'Lance Charge',
      barbarian: 'Crushing Blow',
    };
    await seedSave(page, makeState((s) => (s.boss.maxHp = s.boss.hp = new Decimal(1e12))));
    await open(page);
    const animations = new Set<string>();
    for (const id of AVATAR_IDS) {
      await page.getByTestId(`avatar-${id}`).click();
      await expect(page.getByTestId(`avatar-${id}`)).toContainText(`Special: ${SPECIALS[id]}`);
      await expect(page.getByTestId('avatar-sprite')).toHaveAttribute('data-avatar', id);
      await strike(page);
      await page.waitForTimeout(150);
      await strike(page);
      await page.waitForTimeout(150);
      const special = await strike(page);
      expect(special.move, id).toBe('special');
      await expect(page.locator('.float.move').filter({ hasText: `${SPECIALS[id]}!` })).toHaveCount(1);
      animations.add(special.animation);
      await page.waitForTimeout(500);
    }
    expect(animations.size).toBe(AVATAR_IDS.length);
  });

  test('the avatar stands on the same line as the boss, to its right, at a quarter of its size', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seedSave(
      page,
      makeState((s) => {
        s.level = 4;
        s.bestLevel = 4;
      }),
    );
    await open(page);
    await expect(page.getByTestId('avatar-name')).toHaveText('Medieval Knight · Level 4');
    const avatar = (await page.getByTestId('avatar-sprite').boundingBox())!;
    const boss = (await page.getByTestId('boss-sprite').boundingBox())!;
    expect(Math.abs(avatar.width - boss.width / 4)).toBeLessThan(2);
    expect(Math.abs(avatar.y + avatar.height - (boss.y + boss.height))).toBeLessThan(4);
    expect(boss.x + boss.width).toBeLessThanOrEqual(avatar.x);
  });

  test('the avatar falls down and dies when you are defeated, then gets back up', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.level = 5;
        s.bestLevel = 5;
        s.boss.id = 'dragon';
        s.boss.turn = 4;
        s.boss.maxHp = s.boss.hp = new Decimal(1e12);
        s.hp = new Decimal(0.5);
      }),
    );
    await open(page);
    await expect(page.getByTestId('avatar-sprite')).not.toHaveClass(/dead/);
    await page.getByTestId('boss').click();
    await expect(page.getByTestId('avatar-sprite')).toHaveClass(/dead/);
    await expect(page.locator('#avatar-wrap')).toHaveClass(/dead/);
    await expect(page.getByTestId('avatar-sprite')).toHaveCSS('transform', /matrix/);
    await expect(page.getByTestId('avatar-sprite')).not.toHaveClass(/dead/, { timeout: 5000 });
  });

  test('a hit that does not kill leaves the avatar standing', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.boss.maxHp = s.boss.hp = new Decimal(1e12);
        s.boss.turn = 2;
      }),
    );
    await open(page);
    await page.getByTestId('boss').click();
    await expect(page.getByTestId('player-hp')).not.toContainText('200 / 200');
    await expect(page.getByTestId('avatar-sprite')).not.toHaveClass(/dead/);
  });

  test('resetting progress keeps the chosen avatar', async ({ page }) => {
    await open(page);
    await page.getByTestId('avatar-barbarian').click();
    await page.getByTestId('reset').click();
    await page.getByTestId('confirm-ok').click();
    await expect(page.getByTestId('avatar-sprite')).toHaveAttribute('data-avatar', 'barbarian');
  });
});

test.describe('shop', () => {
  test('buying an upgrade spends money and raises its level', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.money = new Decimal(1000))));
    await open(page);
    await page.getByTestId('tab-shop').click();
    await page.getByTestId('buy-upgrade-damage').click();
    expect(await text(page, 'money')).toBe('975');
    await expect(page.getByTestId('upgrade-damage')).toContainText('Level 1/1000');
  });

  test('buy buttons are disabled when you cannot afford them', async ({ page }) => {
    await open(page);
    await page.getByTestId('tab-shop').click();
    await expect(page.getByTestId('buy-weapon-sword')).toBeDisabled();
  });

  test('weapons can be bought several times and locked weapons are locked', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.money = new Decimal(1000))));
    await open(page);
    await page.getByTestId('tab-shop').click();
    await page.getByTestId('amount-10').click();
    await page.getByTestId('buy-weapon-sword').click();
    await expect(page.getByTestId('weapon-sword')).toContainText('Owned 10');
    await expect(page.getByTestId('weapon-lance')).toContainText('Unlock in the Skill Tree');
    await expect(page.getByTestId('buy-weapon-lance')).toHaveCount(0);
  });

  test('all nine weapons are listed including the Planet Catapult', async ({ page }) => {
    await open(page);
    await page.getByTestId('tab-shop').click();
    await expect(page.locator('[data-testid^="weapon-"]:not([data-testid^="weapon-buy"])')).toHaveCount(9);
    await expect(page.getByTestId('weapon-planet-catapult')).toContainText('Planet Catapult');
  });
});

test.describe('saving', () => {
  test('progress survives a reload', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.boss.hp = new Decimal(1))));
    await open(page);
    await page.getByTestId('boss').click();
    await page.reload();
    await expect(page.getByTestId('boss')).toBeVisible();
    expect(await text(page, 'level')).toBe('2');
    expect(await text(page, 'money')).toBe('10');
  });

  test('a corrupt save starts a fresh game and keeps a backup', async ({ page }) => {
    await page.addInitScript((key) => window.localStorage.setItem(key, '{broken'), CONFIG.saveKey);
    await open(page);
    expect(await text(page, 'level')).toBe('1');
    await expect(page.locator('#toast')).toContainText('damaged');
    const backup = await page.evaluate((key) => window.localStorage.getItem(key), CONFIG.backupKey);
    expect(backup).toBe('{broken');
  });

  test('export then import restores progress after a reset', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.level = 7;
        s.bestLevel = 7;
      }),
    );
    await open(page);
    await page.getByTestId('save-data').click();
    const exported = await page.getByTestId('data-text').inputValue();
    await page.getByTestId('data-close').click();

    await page.getByTestId('reset').click();
    await page.getByTestId('confirm-ok').click();
    await expect(page.getByTestId('level')).toHaveText('1');

    await page.getByTestId('save-data').click();
    await page.getByTestId('data-text').fill(exported);
    await page.getByTestId('data-import').click();
    await expect(page.getByTestId('level')).toHaveText('7');
  });

  test('importing garbage changes nothing', async ({ page }) => {
    await open(page);
    await page.getByTestId('save-data').click();
    await page.getByTestId('data-text').fill('not a save');
    await page.getByTestId('data-import').click();
    await expect(page.locator('#toast')).toContainText('not valid');
    await expect(page.getByTestId('data-dialog')).toBeVisible();
  });

  test('reset wipes progress and cancel keeps it', async ({ page }) => {
    await seedSave(page, makeState((s) => (s.money = new Decimal(500))));
    await open(page);
    await page.getByTestId('reset').click();
    await page.getByTestId('confirm-cancel').click();
    await expect(page.getByTestId('confirm-dialog')).not.toBeVisible();
    await expect(page.getByTestId('money')).toHaveText('500');
    await page.getByTestId('reset').click();
    await page.getByTestId('confirm-ok').click();
    await expect(page.getByTestId('money')).toHaveText('0');
  });

  test('the sound setting persists after a reload', async ({ page }) => {
    await open(page);
    await expect(page.getByTestId('mute')).toContainText('Sound on');
    await page.getByTestId('mute').click();
    await expect(page.getByTestId('mute')).toContainText('Sound off');
    await page.reload();
    await expect(page.getByTestId('mute')).toContainText('Sound off');
  });
});

test.describe('prestige and skill tree', () => {
  const ready = () =>
    makeState((s) => {
      s.level = 25;
      s.bestLevel = 25;
      s.runMoney = new Decimal(16_000);
      s.money = new Decimal(5000);
      s.weapons.sword = 3;
    });

  test('prestige is locked before level 10', async ({ page }) => {
    await open(page);
    await page.getByTestId('tab-prestige').click();
    await expect(page.getByTestId('prestige-btn')).toBeDisabled();
  });

  test('prestige shows a preview, lists gains and losses, and resets the run', async ({ page }) => {
    await seedSave(page, ready());
    await open(page);
    await page.getByTestId('tab-prestige').click();
    expect(await text(page, 'diamond-preview')).toBe('2');
    await page.getByTestId('prestige-btn').click();
    await expect(page.getByTestId('confirm-dialog')).toContainText('You gain');
    await expect(page.getByTestId('confirm-dialog')).toContainText('You lose');
    await page.getByTestId('confirm-ok').click();
    await expect(page.getByTestId('level')).toHaveText('1');
    await expect(page.getByTestId('money')).toHaveText('0');
    await expect(page.getByTestId('diamonds')).toHaveText('2');
    await page.getByTestId('tab-prestige').click();
    await expect(page.getByTestId('prestige-count')).toHaveText('1');
    await expect(page.getByTestId('prestige-level-needed')).toHaveText('10');
    await expect(page.getByTestId('prestige-btn')).toBeDisabled();
  });

  test('cancelling the prestige dialog changes nothing', async ({ page }) => {
    await seedSave(page, ready());
    await open(page);
    await page.getByTestId('tab-prestige').click();
    await page.getByTestId('prestige-btn').click();
    await page.getByTestId('confirm-cancel').click();
    await expect(page.getByTestId('confirm-dialog')).not.toBeVisible();
    await expect(page.getByTestId('level')).toHaveText('25');
    await expect(page.getByTestId('diamonds')).toHaveText('0');
  });

  test('a low reward shows a warning in the dialog, and a bigger one does not', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.bestLevel = 10;
        s.level = 10;
      }),
    );
    await open(page);
    await page.getByTestId('tab-prestige').click();
    expect(await text(page, 'diamond-preview')).toBe('1');
    await page.getByTestId('prestige-btn').click();
    await expect(page.getByTestId('low-warning')).toContainText('Best Level 20');
  });

  test('level 30 gives 3 diamonds and no low-reward warning', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.bestLevel = 30;
        s.level = 30;
      }),
    );
    await open(page);
    await page.getByTestId('tab-prestige').click();
    expect(await text(page, 'diamond-preview')).toBe('3');
    await page.getByTestId('prestige-btn').click();
    await expect(page.getByTestId('confirm-dialog')).toContainText('You gain');
    await expect(page.getByTestId('low-warning')).toHaveCount(0);
  });

  test('skills need their prerequisites and diamonds, and weapon unlocks open the shop', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.diamonds = new Decimal(10);
        s.money = new Decimal(5000);
      }),
    );
    await open(page);
    await page.getByTestId('tab-prestige').click();
    await expect(page.getByTestId('skill-off-crit')).toHaveAttribute('data-status', 'locked');
    await page.getByTestId('skill-off-power').click();
    await expect(page.getByTestId('skill-off-crit')).toHaveAttribute('data-status', 'available');
    await page.getByTestId('skill-unlock-lance').click();
    await expect(page.getByTestId('skill-unlock-lance')).toHaveAttribute('data-status', 'maxed');
    expect(await text(page, 'diamonds')).toBe('6');
    await page.getByTestId('tab-shop').click();
    await expect(page.getByTestId('buy-weapon-lance')).toBeEnabled();
  });

  test('respec refunds diamonds minus the fee', async ({ page }) => {
    await seedSave(
      page,
      makeState((s) => {
        s.diamonds = new Decimal(10);
        s.skills['off-power'] = 2;
      }),
    );
    await open(page);
    await page.getByTestId('tab-prestige').click();
    await page.getByTestId('respec').click();
    await page.getByTestId('confirm-ok').click();
    // spent 1 + 2 = 3 diamonds, fee 1 -> +2
    await expect(page.getByTestId('diamonds')).toHaveText('12');
  });
});
