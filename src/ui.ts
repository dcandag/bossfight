import {
  AVATARS,
  BOSS_BY_ID,
  CONFIG,
  SKILLS,
  UPGRADES,
  WEAPONS,
  type SkillDef,
  type UpgradeId,
} from './config';
import { AudioPlayer, type Sound } from './audio';
import { fmt, fmtPct } from './format';
import { AvatarView, SpriteView, drawAvatarThumbs } from './spriteview';
import {
  baseBossDamage,
  buySkill,
  buyUpgradeMany,
  buyWeaponMany,
  canPrestige,
  clickDamage,
  createClickLimiter,
  createInitialState,
  defenseReductionPct,
  damageTaken,
  diamondsFor,
  getStats,
  isWeaponUnlocked,
  performClick,
  prestige,
  prestigeIsLowReward,
  prestigeMultiplier,
  prestigeUnlockLevel,
  respec,
  respecFee,
  respecableSpent,
  levelForNextDiamond,
  skillCost,
  skillLevel,
  skillPrereqsMet,
  upgradeCost,
  weaponPrice,
  type BuyAmount,
} from './logic';
import { clearSave, exportSave, importSave, saveGame, type StorageLike } from './save';
import type { GameState, Rng } from './state';

type Tab = 'fight' | 'shop' | 'prestige';

const NODE_W = 132;
const NODE_H = 76;
const GAP_X = 22;
const GAP_Y = 30;
const MAX_FLOATS = 14;

function el<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing element ${selector}`);
  return found;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class Game {
  private tab: Tab = 'fight';
  private buyAmount: BuyAmount = 1;
  private readonly allowClick = createClickLimiter();
  private readonly audio = new AudioPlayer();
  private readonly root: HTMLElement;
  private readonly sprite: SpriteView;
  private readonly avatar: AvatarView;
  private toastTimer = 0;

  constructor(
    root: HTMLElement,
    private readonly state: GameState,
    private readonly storage: StorageLike,
    private readonly rng: Rng,
    startMessage?: string,
  ) {
    this.root = root;
    this.audio.muted = state.settings.muted;
    this.buildShell();
    this.sprite = new SpriteView(el<HTMLCanvasElement>(this.root, '#boss-sprite'));
    this.avatar = new AvatarView(el<HTMLCanvasElement>(this.root, '#avatar-sprite'));
    this.buildAvatarPicker();
    this.bindEvents();
    this.renderAll();
    if (startMessage) this.toast(startMessage, 'bad', 8000);
    window.setInterval(() => this.save(), CONFIG.autosaveMs);
    window.addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.save();
    });
  }

  private save(): void {
    saveGame(this.storage, this.state);
  }

  // ---- Layout ----

  private buildShell(): void {
    this.root.innerHTML = `
      <header class="topbar">
        <h1>Boss Fight</h1>
        <dl class="resources">
          <div><dt>Your Level</dt><dd data-testid="level" id="res-level"></dd></div>
          <div><dt>Your Best</dt><dd data-testid="best-level" id="res-best"></dd></div>
          <div><dt>Money 💰</dt><dd data-testid="money" id="res-money"></dd></div>
          <div><dt>Diamonds 💎</dt><dd data-testid="diamonds" id="res-diamonds"></dd></div>
        </dl>
      </header>
      <nav class="tabs" role="tablist">
        <button role="tab" data-tab="fight" data-testid="tab-fight">⚔️ Fight</button>
        <button role="tab" data-tab="shop" data-testid="tab-shop">🛒 Shop</button>
        <button role="tab" data-tab="prestige" data-testid="tab-prestige">✨ Prestige</button>
      </nav>
      <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>

      <main>
        <section id="panel-fight" role="tabpanel">
          <div class="arena" id="arena">
            <div class="stage">
              <div class="fighter boss-side">
                <div class="boss-name fighter-name" id="boss-name" data-testid="boss-name"></div>
                <button class="boss" id="boss" data-testid="boss" aria-label="Attack the boss"><div class="sprite-wrap"><canvas id="boss-sprite" class="sprite" data-testid="boss-sprite" role="img" aria-label="Boss sprite"></canvas></div></button>
              </div>
              <div class="fighter player-side">
                <div class="fighter-name" id="avatar-name" data-testid="avatar-name"></div>
                <div class="avatar-flip"><div class="avatar-wrap" id="avatar-wrap"><canvas id="avatar-sprite" class="avatar-sprite" data-testid="avatar-sprite" role="img" aria-label="Your avatar"></canvas></div></div>
              </div>
            </div>
            <div class="floats" id="floats" aria-hidden="true"></div>
            <div class="bar boss-bar"><div class="fill" id="boss-fill"></div><span id="boss-hp" data-testid="boss-hp"></span></div>
            <div class="attack-info" id="attack-info" data-testid="attack-info"></div>
            <div class="bar player-bar"><div class="fill" id="player-fill"></div><span id="player-hp" data-testid="player-hp"></span></div>
          </div>
          <ul class="stats" id="stats"></ul>
          <h2>Choose your avatar</h2>
          <div class="avatars" id="avatars" role="group" aria-label="Choose your avatar"></div>
        </section>

        <section id="panel-shop" role="tabpanel" hidden>
          <div class="buy-amount" role="group" aria-label="Buy amount">
            <span>Buy:</span>
            <button data-amount="1" data-testid="amount-1">x1</button>
            <button data-amount="10" data-testid="amount-10">x10</button>
            <button data-amount="max" data-testid="amount-max">Max</button>
          </div>
          <h2>Weapons</h2>
          <div id="weapons" class="list"></div>
          <h2>Upgrades</h2>
          <div id="upgrades" class="list"></div>
        </section>

        <section id="panel-prestige" role="tabpanel" hidden>
          <div class="card" id="prestige-card"></div>
          <h2>Skill Tree</h2>
          <p class="hint">Spend Diamonds on permanent bonuses. Weapon unlocks are permanent and are not refunded by respec.</p>
          <div class="respec-row">
            <button id="respec" data-testid="respec"></button>
            <span class="key"><i class="dot offense"></i>Offense <i class="dot survival"></i>Survival <i class="dot economy"></i>Economy</span>
          </div>
          <div class="tree-scroll"><div class="tree" id="tree"></div></div>
        </section>
      </main>

      <footer class="footer">
        <button id="mute" data-testid="mute"></button>
        <button id="save-data" data-testid="save-data">💾 Export / Import</button>
        <button id="reset" data-testid="reset">🗑️ Reset progress</button>
      </footer>

      <dialog id="confirm-dialog" data-testid="confirm-dialog">
        <form method="dialog">
          <h2 id="confirm-title"></h2>
          <div id="confirm-body"></div>
          <div class="dialog-buttons">
            <button value="cancel" data-testid="confirm-cancel">Cancel</button>
            <button value="confirm" id="confirm-ok" data-testid="confirm-ok" class="primary"></button>
          </div>
        </form>
      </dialog>

      <dialog id="data-dialog" data-testid="data-dialog">
        <form method="dialog">
          <h2>Save data</h2>
          <p>Copy this text to back up your progress, or paste a backup here and press Import.</p>
          <textarea id="data-text" data-testid="data-text" rows="6" spellcheck="false"></textarea>
          <div class="dialog-buttons">
            <button type="button" id="data-import" data-testid="data-import">Import</button>
            <button value="close" data-testid="data-close">Close</button>
          </div>
        </form>
      </dialog>`;
  }

  private buildAvatarPicker(): void {
    const box = el(this.root, '#avatars');
    box.innerHTML = AVATARS.map(
      (a) => `<button class="avatar-choice" data-avatar="${a.id}" data-testid="avatar-${a.id}" aria-pressed="false">
        <canvas width="96" height="96" aria-hidden="true"></canvas><span>${a.emoji} ${a.name}</span><small>Special: ${a.special}</small></button>`,
    ).join('');
    box.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-avatar]');
      if (!btn || btn.dataset.avatar === this.state.settings.avatar) return;
      this.state.settings.avatar = btn.dataset.avatar!;
      this.save();
      this.renderAll();
    });
    const thumbs = new Map<string, HTMLCanvasElement>();
    box.querySelectorAll<HTMLButtonElement>('[data-avatar]').forEach((b) => thumbs.set(b.dataset.avatar!, el<HTMLCanvasElement>(b, 'canvas')));
    drawAvatarThumbs(thumbs);
  }

  private bindEvents(): void {
    const r = this.root;
    r.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => this.setTab(b.dataset.tab as Tab)),
    );
    el(r, '#boss').addEventListener('click', () => this.onBossClick());
    r.querySelectorAll<HTMLButtonElement>('[data-amount]').forEach((b) =>
      b.addEventListener('click', () => {
        const value = b.dataset.amount!;
        this.buyAmount = value === 'max' ? 'max' : (Number(value) as 1 | 10);
        this.renderShop();
      }),
    );
    el(r, '#weapons').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-weapon]');
      if (btn && buyWeaponMany(this.state, btn.dataset.weapon!, this.buyAmount) > 0) this.afterPurchase();
    });
    el(r, '#upgrades').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-upgrade]');
      if (btn && buyUpgradeMany(this.state, btn.dataset.upgrade as UpgradeId, this.buyAmount) > 0) this.afterPurchase();
    });
    el(r, '#tree').addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-skill]');
      if (btn && buySkill(this.state, btn.dataset.skill!)) this.afterPurchase();
    });
    el(r, '#respec').addEventListener('click', () => void this.onRespec());
    el(r, '#mute').addEventListener('click', () => {
      this.state.settings.muted = !this.state.settings.muted;
      this.audio.muted = this.state.settings.muted;
      this.save();
      this.renderFooter();
    });
    el(r, '#reset').addEventListener('click', () => void this.onReset());
    el(r, '#save-data').addEventListener('click', () => this.openDataDialog());
    el(r, '#data-import').addEventListener('click', () => this.onImport());
  }

  // ---- Actions ----

  private setTab(tab: Tab): void {
    this.tab = tab;
    this.renderAll();
  }

  private play(sound: Sound): void {
    this.audio.play(sound);
  }

  private afterPurchase(): void {
    this.play('buy');
    this.save();
    this.renderAll();
  }

  private onBossClick(): void {
    if (!this.allowClick(performance.now())) return;
    const fought = BOSS_BY_ID.get(this.state.boss.id)!;
    const result = performClick(this.state, this.rng);
    const motion = !prefersReducedMotion();

    this.spawnFloat(`-${fmt(result.damage)}`, result.crit ? 'crit' : 'hit');
    this.sprite.hit();
    const move = this.avatar.strike();
    if (move) this.spawnFloat(`${move.name}!`, 'move');
    if (motion) this.pulse(el(this.root, '#boss'), 'hit-flash');
    this.play(result.crit ? 'crit' : 'hit');

    if (result.taken) {
      this.spawnFloat(`-${fmt(result.taken)} HP`, 'taken');
      this.sprite.attack();
      this.avatar.hurt();
      if (motion) this.pulse(el(this.root, '#arena'), 'red-flash');
      this.play('bossHit');
    }
    if (result.victory) {
      this.toast(
        `Victory! +${fmt(result.victory.reward)} 💰 · ${fought.name} is now Level ${result.victory.bossLevel} · your level ${this.state.level}`,
        'good',
      );
      this.play('victory');
      this.save();
    }
    if (result.defeat) {
      this.toast(
        `Defeated by ${fought.name}! Your level ${result.defeat.toLevel}, ${fought.name} drops to Level ${result.defeat.bossLevel}.`,
        'bad',
      );
      this.play('defeat');
      this.avatar.die();
      this.save();
    }
    this.renderAll();
  }

  private async onRespec(): Promise<void> {
    const fee = respecFee(this.state);
    if (respecableSpent(this.state) === 0) return;
    if (this.state.diamonds.lt(fee)) {
      this.toast(`You need ${fee} 💎 to respec.`, 'bad');
      return;
    }
    const ok = await this.confirm(
      'Respec skill tree?',
      `<p>All leveled skills are reset and your spent Diamonds are refunded, minus a fee of <strong>${fee} 💎</strong>. Weapon unlocks are kept.</p>`,
      'Respec',
    );
    if (ok && respec(this.state)) this.afterPurchase();
  }

  private async onReset(): Promise<void> {
    const ok = await this.confirm(
      'Reset all progress?',
      '<p>This deletes your whole save, including Diamonds and the Skill Tree. It cannot be undone.</p>',
      'Reset everything',
    );
    if (!ok) return;
    clearSave(this.storage);
    const fresh = createInitialState(this.rng);
    fresh.settings.muted = this.state.settings.muted;
    fresh.settings.avatar = this.state.settings.avatar;
    Object.assign(this.state, fresh);
    this.save();
    this.renderAll();
    this.toast('Progress reset.', 'good');
  }

  private openDataDialog(): void {
    el<HTMLTextAreaElement>(this.root, '#data-text').value = exportSave(this.state);
    el<HTMLDialogElement>(this.root, '#data-dialog').showModal();
  }

  private onImport(): void {
    const text = el<HTMLTextAreaElement>(this.root, '#data-text').value;
    const imported = importSave(text);
    if (!imported) {
      this.toast('That save text is not valid. Nothing was changed.', 'bad');
      return;
    }
    Object.assign(this.state, imported);
    this.audio.muted = this.state.settings.muted;
    this.save();
    el<HTMLDialogElement>(this.root, '#data-dialog').close();
    this.renderAll();
    this.toast('Save imported.', 'good');
  }

  private async onPrestige(): Promise<void> {
    if (!canPrestige(this.state)) return;
    const gain = diamondsFor(this.state);
    const nextMult = prestigeMultiplier(this.state).mul(CONFIG.prestigeMultiplier);
    const low = prestigeIsLowReward(this.state);
    const warning = low
      ? `<p class="warn" data-testid="low-warning">⚠️ Low reward: you would only get ${fmt(gain)} 💎. Reach Best Level ${levelForNextDiamond(this.state)} for the next Diamond (1 💎 per ${CONFIG.levelsPerDiamond} levels).</p>`
      : '';
    const ok = await this.confirm(
      'Prestige?',
      `<p><strong>You gain:</strong></p>
       <ul><li>💎 ${fmt(gain)} Diamonds</li><li>✨ Multiplier x${fmt(nextMult)} (permanent)</li></ul>
       <p><strong>You lose:</strong></p>
       <ul><li>Level and Best Level (back to 1)</li><li>Money and Run Money</li><li>Money upgrades</li><li>Weapon copies</li></ul>
       <p><strong>You keep:</strong> Diamonds, the Skill Tree, weapon unlocks and your Prestige count.</p>
       ${warning}`,
      'Prestige now',
    );
    if (!ok || !prestige(this.state, this.rng)) return;
    this.play('victory');
    this.save();
    this.setTab('fight');
    this.toast(`Prestiged! +${fmt(gain)} 💎`, 'good');
  }

  private confirm(title: string, bodyHtml: string, okLabel: string): Promise<boolean> {
    const dialog = el<HTMLDialogElement>(this.root, '#confirm-dialog');
    el(this.root, '#confirm-title').textContent = title;
    el(this.root, '#confirm-body').innerHTML = bodyHtml;
    el(this.root, '#confirm-ok').textContent = okLabel;
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
      dialog.returnValue = 'cancel';
      dialog.showModal();
    });
  }

  // ---- Feedback ----

  private toast(message: string, kind: 'good' | 'bad', ms = 2500): void {
    const box = el(this.root, '#toast');
    box.textContent = message;
    box.className = `toast ${kind}`;
    box.hidden = false;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (box.hidden = true), ms);
  }

  private spawnFloat(text: string, kind: 'hit' | 'crit' | 'taken' | 'move'): void {
    if (prefersReducedMotion()) return;
    const layer = el(this.root, '#floats');
    while (layer.childElementCount >= MAX_FLOATS) layer.firstElementChild?.remove();
    const node = document.createElement('span');
    node.className = `float ${kind}`;
    node.textContent = text;
    // Damage to the boss floats over the boss (left), damage to you and your move name over your avatar (right).
    const left = kind === 'move' ? 62 : kind === 'taken' ? 62 + Math.random() * 20 : 10 + Math.random() * 35;
    node.style.left = `${left}%`;
    node.addEventListener('animationend', () => node.remove());
    layer.appendChild(node);
  }

  private pulse(target: HTMLElement, cls: string): void {
    target.classList.remove(cls);
    void target.offsetWidth;
    target.classList.add(cls);
  }

  // ---- Rendering ----

  private renderAll(): void {
    this.renderHeader();
    this.renderTabs();
    if (this.tab === 'fight') this.renderFight();
    if (this.tab === 'shop') this.renderShop();
    if (this.tab === 'prestige') this.renderPrestige();
    this.renderFooter();
  }

  private renderHeader(): void {
    const s = this.state;
    el(this.root, '#res-level').textContent = String(s.level);
    el(this.root, '#res-best').textContent = String(s.bestLevel);
    el(this.root, '#res-money').textContent = fmt(s.money);
    el(this.root, '#res-diamonds').textContent = fmt(s.diamonds);
  }

  private renderTabs(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => {
      const active = b.dataset.tab === this.tab;
      b.setAttribute('aria-selected', String(active));
      b.classList.toggle('active', active);
    });
    for (const name of ['fight', 'shop', 'prestige'] as const) {
      el(this.root, `#panel-${name}`).hidden = name !== this.tab;
    }
  }

  private renderFooter(): void {
    el(this.root, '#mute').textContent = this.state.settings.muted ? '🔇 Sound off' : '🔊 Sound on';
  }

  private renderFight(): void {
    const s = this.state;
    const boss = BOSS_BY_ID.get(s.boss.id)!;
    const stats = getStats(s);

    el(this.root, '#boss-name').textContent = `${boss.name} · Level ${s.boss.level}`;
    this.sprite.setBoss(boss.id);
    this.avatar.setAvatar(s.settings.avatar);
    this.root.querySelectorAll<HTMLButtonElement>('[data-avatar].avatar-choice').forEach((b) => {
      const chosen = b.dataset.avatar === s.settings.avatar;
      b.setAttribute('aria-pressed', String(chosen));
      b.classList.toggle('active', chosen);
    });
    const chosenAvatar = AVATARS.find((a) => a.id === s.settings.avatar);
    el(this.root, '#avatar-name').textContent = `${chosenAvatar?.name ?? 'You'} · Level ${s.level}`;
    el(this.root, '#avatar-sprite').setAttribute('aria-label', `Your avatar: ${chosenAvatar?.name ?? ''}`);
    el(this.root, '#boss').setAttribute('aria-label', `Attack ${boss.name}`);
    const bossPct = Math.max(0, s.boss.hp.div(s.boss.maxHp).toNumber()) * 100;
    el(this.root, '#boss-fill').style.width = `${bossPct}%`;
    el(this.root, '#boss-hp').textContent = `${fmt(s.boss.hp.max(0))} / ${fmt(s.boss.maxHp)}`;

    const left = boss.n - s.boss.turn;
    el(this.root, '#attack-info').textContent = `Attacks every ${boss.n} clicks · next hit in ${left} click${left === 1 ? '' : 's'}`;

    const playerPct = Math.max(0, s.hp.div(stats.maxHp).toNumber()) * 100;
    el(this.root, '#player-fill').style.width = `${playerPct}%`;
    el(this.root, '#player-hp').textContent = `You: ${fmt(s.hp.max(0))} / ${fmt(stats.maxHp)} HP`;

    const hit = damageTaken(baseBossDamage(s.boss.level).mul(boss.dmgMult), stats.defense);
    const rows = [
      `Damage per click: ${fmt(clickDamage(s, stats))}`,
      `Crit: ${fmtPct(stats.critChance)} chance, x${stats.critMult.toFixed(1)}`,
      `Defense: ${fmt(stats.defense)} (${defenseReductionPct(stats.defense).toFixed(1)}% less damage)`,
      `Boss hits you for ${fmt(hit)}`,
      `Prestige multiplier: x${fmt(prestigeMultiplier(s))}`,
    ];
    el(this.root, '#stats').innerHTML = rows.map((r) => `<li>${r}</li>`).join('');
  }

  private amountLabel(): string {
    return this.buyAmount === 'max' ? 'Max' : `x${this.buyAmount}`;
  }

  private renderShop(): void {
    const s = this.state;
    const stats = getStats(s);
    this.root.querySelectorAll<HTMLButtonElement>('[data-amount]').forEach((b) => {
      b.classList.toggle('active', b.dataset.amount === String(this.buyAmount));
    });

    const weaponRows = WEAPONS.map((w) => {
      const owned = s.weapons[w.id] ?? 0;
      if (!isWeaponUnlocked(s, w.id)) {
        return `<div class="row locked" data-testid="weapon-${w.id}">
          <div class="row-main"><strong>🔒 ${w.name}</strong><small>Unlock in the Skill Tree · ${fmt(w.baseDamage)} damage each</small></div>
        </div>`;
      }
      const price = weaponPrice(w.id, owned, stats.costMult);
      const afford = s.money.gte(price);
      return `<div class="row" data-testid="weapon-${w.id}">
        <div class="row-main"><strong>${w.emoji} ${w.name}</strong>
          <small>Owned ${owned} · +${fmt(w.baseDamage)} damage each</small></div>
        <button data-weapon="${w.id}" data-testid="buy-weapon-${w.id}" ${afford ? '' : 'disabled'}>Buy ${this.amountLabel()} · ${fmt(price)} 💰</button>
      </div>`;
    });
    el(this.root, '#weapons').innerHTML = weaponRows.join('');

    const upgradeRows = UPGRADES.map((u) => {
      const level = s.upgrades[u.id];
      const maxed = level >= u.maxLevel;
      const cost = upgradeCost(u.id, level, stats.costMult);
      const afford = !maxed && s.money.gte(cost);
      return `<div class="row" data-testid="upgrade-${u.id}">
        <div class="row-main"><strong>${u.emoji} ${u.name}</strong>
          <small>Level ${level}/${u.maxLevel} · ${u.describe(level)}</small></div>
        <button data-upgrade="${u.id}" data-testid="buy-upgrade-${u.id}" ${afford ? '' : 'disabled'}>${
          maxed ? 'MAX' : `Buy ${this.amountLabel()} · ${fmt(cost)} 💰`
        }</button>
      </div>`;
    });
    el(this.root, '#upgrades').innerHTML = upgradeRows.join('');
  }

  private renderPrestige(): void {
    const s = this.state;
    const unlocked = canPrestige(s);
    const gain = diamondsFor(s);
    const card = el(this.root, '#prestige-card');
    card.innerHTML = `
      <h2>Prestige</h2>
      <p>Reset to Level 1 for 💎 Diamonds and a permanent x${CONFIG.prestigeMultiplier} multiplier.</p>
      <ul>
        <li>Prestiges so far: <strong data-testid="prestige-count">${s.prestigeCount}</strong></li>
        <li>Prestige is available every time a run reaches Level <strong data-testid="prestige-level-needed">${prestigeUnlockLevel()}</strong></li>
        <li>Current multiplier: x${fmt(prestigeMultiplier(s))}</li>
        <li>Diamonds if you prestige now: <strong data-testid="diamond-preview">${unlocked ? fmt(gain) : '—'}</strong></li>
        <li>Your Best Level: ${s.bestLevel} · next 💎 at Best Level ${levelForNextDiamond(s)} (1 💎 per ${CONFIG.levelsPerDiamond} levels)</li>
      </ul>
      <button id="prestige-btn" data-testid="prestige-btn" class="primary" ${unlocked ? '' : 'disabled'}>
        ${unlocked ? 'Prestige…' : `Unlock at Level ${prestigeUnlockLevel()}`}
      </button>`;
    el(card, '#prestige-btn').addEventListener('click', () => void this.onPrestige());

    const fee = respecFee(s);
    const respecBtn = el<HTMLButtonElement>(this.root, '#respec');
    respecBtn.textContent = `Respec (fee ${fee} 💎)`;
    respecBtn.disabled = respecableSpent(s) === 0 || s.diamonds.lt(fee);

    this.renderTree();
  }

  private skillState(def: SkillDef): 'maxed' | 'available' | 'unaffordable' | 'locked' {
    const level = skillLevel(this.state, def.id);
    if (level >= def.maxLevel) return 'maxed';
    if (!skillPrereqsMet(this.state, def)) return 'locked';
    return this.state.diamonds.gte(skillCost(def, level)) ? 'available' : 'unaffordable';
  }

  private renderTree(): void {
    const pos = (def: SkillDef) => ({ x: def.x * (NODE_W + GAP_X), y: def.y * (NODE_H + GAP_Y) });
    const maxX = Math.max(...SKILLS.map((d) => d.x)) + 1;
    const maxY = Math.max(...SKILLS.map((d) => d.y)) + 1;
    const width = maxX * (NODE_W + GAP_X) - GAP_X;
    const height = maxY * (NODE_H + GAP_Y) - GAP_Y;

    const lines = SKILLS.flatMap((def) =>
      def.prereqs.map((p) => {
        const from = SKILLS.find((d) => d.id === p)!;
        const a = pos(from);
        const b = pos(def);
        const done = skillLevel(this.state, p) >= 1;
        return `<line x1="${a.x + NODE_W / 2}" y1="${a.y + NODE_H / 2}" x2="${b.x + NODE_W / 2}" y2="${b.y + NODE_H / 2}" class="${done ? 'on' : ''}" />`;
      }),
    ).join('');

    const nodes = SKILLS.map((def) => {
      const level = skillLevel(this.state, def.id);
      const status = this.skillState(def);
      const { x, y } = pos(def);
      const cost = skillCost(def, level);
      const label =
        status === 'maxed'
          ? def.kind === 'unlock'
            ? 'Unlocked'
            : 'MAX'
          : `${def.kind === 'leveled' ? `Lv ${level}/${def.maxLevel} · ` : ''}${cost} 💎`;
      return `<button class="node ${def.branch} ${status}" style="left:${x}px;top:${y}px;width:${NODE_W}px;height:${NODE_H}px"
        data-skill="${def.id}" data-testid="skill-${def.id}" data-status="${status}" title="${def.description}"
        ${status === 'available' ? '' : 'aria-disabled="true"'}>
        <strong>${def.name}</strong><small>${label}</small></button>`;
    }).join('');

    const tree = el(this.root, '#tree');
    tree.style.width = `${width}px`;
    tree.style.height = `${height}px`;
    tree.innerHTML = `<svg width="${width}" height="${height}" aria-hidden="true">${lines}</svg>${nodes}`;
  }
}
