/**
 * Phase 7 — XP, levels, streaks, weekly challenge, unlock gates (client-side).
 */
import { SaveSystem } from './SaveSystem.js';

const XP_PER_LEVEL = 120; // soft curve base

export class ProgressionSystem {
  constructor() {
    this.data = SaveSystem.loadGame();
    this.xp = this.data.xp || 0;
    this.level = this.data.currentLevel || 1;
    this.streak = this.data.loginStreak || 0;
    this.lastLoginDay = this.data.lastLoginDay || null;
    this.weekly = this.data.weekly || this._newWeekly();
    this.unlockedDrivers = this.data.unlockedDrivers || ['ruffneck', 'bello'];
    this.unlockedKekes = this.data.unlockedKekes || ['standard_yellow'];
    this._touchLogin();
    window.__kanoProgress = this;
  }

  _newWeekly() {
    const week = this._weekId();
    return {
      weekId: week,
      drops: 0,
      earn: 0,
      targetDrops: 12,
      targetEarn: 8000,
      claimed: false
    };
  }

  _weekId() {
    const d = new Date();
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
    return `${d.getFullYear()}-W${week}`;
  }

  _dayId() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  _touchLogin() {
    const day = this._dayId();
    if (this.lastLoginDay === day) return;
    const prev = this.lastLoginDay;
    this.lastLoginDay = day;
    if (prev) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yId = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
      this.streak = prev === yId ? (this.streak || 0) + 1 : 1;
    } else {
      this.streak = 1;
    }
    // Weekly roll
    if (!this.weekly || this.weekly.weekId !== this._weekId()) {
      this.weekly = this._newWeekly();
    }
    this.persist();
  }

  xpToNext() {
    return Math.round(XP_PER_LEVEL * (1 + (this.level - 1) * 0.35));
  }

  addXp(amount, hudCallback) {
    let a = Math.max(0, Math.round(amount));
    if (this.streak >= 3) a = Math.round(a * 1.1);
    if (this.streak >= 7) a = Math.round(a * 1.15);
    this.xp += a;
    let leveled = false;
    while (this.xp >= this.xpToNext()) {
      this.xp -= this.xpToNext();
      this.level += 1;
      leveled = true;
      this._onLevelUp(hudCallback);
    }
    this.persist();
    return { xp: this.xp, level: this.level, leveled, gained: a };
  }

  _onLevelUp(hudCallback) {
    // Unlock gates
    if (this.level >= 2 && !this.unlockedDrivers.includes('sani')) {
      this.unlockedDrivers.push('sani');
      hudCallback?.({ msg: '🔓 Driver unlocked: Sani "Dan Ladi"' });
    }
    if (this.level >= 3 && !this.unlockedDrivers.includes('zainab')) {
      this.unlockedDrivers.push('zainab');
      hudCallback?.({ msg: '🔓 Driver unlocked: Zainab "Kano Queen"' });
    }
    if (this.level >= 2 && !this.unlockedKekes.includes('paint_green')) {
      this.unlockedKekes.push('paint_green');
      hudCallback?.({ msg: '🎨 Paint unlocked: Green body' });
    }
    if (this.level >= 4 && !this.unlockedKekes.includes('paint_blue')) {
      this.unlockedKekes.push('paint_blue');
      hudCallback?.({ msg: '🎨 Paint unlocked: Blue body' });
    }
    hudCallback?.({ msg: `⭐ Level ${this.level}!` });
  }

  onDropoff(fare, combo = 1, hudCallback) {
    if (!this.weekly || this.weekly.weekId !== this._weekId()) this.weekly = this._newWeekly();
    this.weekly.drops = (this.weekly.drops || 0) + 1;
    this.weekly.earn = (this.weekly.earn || 0) + (fare || 0);
    const xp = 18 + Math.min(40, Math.round((fare || 0) / 80)) + Math.min(20, (combo || 1) * 3);
    const r = this.addXp(xp, hudCallback);
    this._checkWeekly(hudCallback);
    this.persist();
    return r;
  }

  _checkWeekly(hudCallback) {
    if (this.weekly.claimed) return;
    if (this.weekly.drops >= this.weekly.targetDrops && this.weekly.earn >= this.weekly.targetEarn) {
      this.weekly.claimed = true;
      const bonus = 2500 + this.streak * 100;
      try {
        window.__kanoEconomy?.spend?.(-bonus); // negative spend = add if we only have spend
      } catch (e) {}
      try {
        if (window.__kanoEconomy) {
          window.__kanoEconomy.cash = (window.__kanoEconomy.cash || 0) + bonus;
          window.__kanoEconomy._persist?.();
        }
      } catch (e) {}
      this.addXp(80, hudCallback);
      hudCallback?.({ msg: `📅 Weekly challenge complete! +₦${bonus}` });
      this.persist();
    }
  }

  claimDaily(hudCallback) {
    const day = this._dayId();
    if (this.data.lastDailyClaim === day) {
      return { ok: false, msg: 'Already claimed today' };
    }
    const base = 800 + Math.min(700, this.streak * 100);
    this.data.lastDailyClaim = day;
    try {
      if (window.__kanoEconomy) {
        window.__kanoEconomy.cash = (window.__kanoEconomy.cash || 0) + base;
        window.__kanoEconomy._persist?.();
      }
    } catch (e) {}
    this.addXp(25 + this.streak * 2, hudCallback);
    this.persist();
    hudCallback?.({ msg: `🎁 Daily reward +₦${base} · streak ${this.streak}` });
    return { ok: true, amount: base, streak: this.streak };
  }

  persist() {
    this.data = SaveSystem.saveGame({
      ...this.data,
      xp: this.xp,
      currentLevel: this.level,
      loginStreak: this.streak,
      lastLoginDay: this.lastLoginDay,
      weekly: this.weekly,
      unlockedDrivers: this.unlockedDrivers,
      unlockedKekes: this.unlockedKekes,
      lastDailyClaim: this.data.lastDailyClaim
    });
  }

  summary() {
    return {
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext(),
      streak: this.streak,
      weekly: this.weekly,
      unlockedDrivers: this.unlockedDrivers,
      unlockedKekes: this.unlockedKekes
    };
  }
}
