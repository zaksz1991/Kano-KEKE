/**
 * Phase 6 — client-side economy: cash, reputation, ride quality, fuel spend.
 * Persists via SaveSystem when available.
 */
export class EconomyLoop {
  constructor(saveSystem = null) {
    this.save = saveSystem;
    this.cash = 1500;
    this.reputation = 50; // 0–100
    this.ridesToday = 0;
    this.earnedToday = 0;
    this.spentToday = 0;
    this.lastRideQuality = 100;
    this._load();
  }

  _load() {
    try {
      const d = this.save?.load?.() || JSON.parse(localStorage.getItem('kano_keke_save_v1') || '{}');
      if (typeof d.cash === 'number') this.cash = d.cash;
      if (typeof d.reputation === 'number') this.reputation = d.reputation;
    } catch (e) {}
    window.__kanoCash = this.cash;
    window.__kanoRep = this.reputation;
  }

  _persist() {
    window.__kanoCash = this.cash;
    window.__kanoRep = this.reputation;
    try {
      if (this.save?.save) {
        this.save.save({ cash: this.cash, reputation: this.reputation });
      } else {
        const prev = JSON.parse(localStorage.getItem('kano_keke_save_v1') || '{}');
        localStorage.setItem(
          'kano_keke_save_v1',
          JSON.stringify({ ...prev, cash: this.cash, reputation: this.reputation })
        );
      }
    } catch (e) {}
  }

  /**
   * After drop-off: fare already computed by PassengerManager.
   * quality 0–100 from smooth stop / speed / mood.
   */
  onDropoff(fare, quality = 80) {
    const q = Math.max(0, Math.min(100, quality));
    this.lastRideQuality = q;
    let mult = 1;
    if (q >= 90) mult = 1.15;
    else if (q < 50) mult = 0.85;
    if (this.reputation >= 75) mult *= 1.05;
    if (this.reputation <= 30) mult *= 0.9;

    const paid = Math.round(fare * mult);
    this.cash += paid;
    this.earnedToday += paid;
    this.ridesToday += 1;

    // Reputation drift
    if (q >= 85) this.reputation = Math.min(100, this.reputation + 1.2);
    else if (q < 45) this.reputation = Math.max(0, this.reputation - 2);
    else this.reputation = Math.min(100, this.reputation + 0.3);

    this._persist();
    return { paid, mult, reputation: this.reputation, cash: this.cash };
  }

  spend(amount, reason = '') {
    const a = Math.max(0, Math.round(amount));
    if (this.cash < a) return { ok: false, need: a, cash: this.cash };
    this.cash -= a;
    this.spentToday += a;
    this._persist();
    return { ok: true, cash: this.cash, reason };
  }

  canAfford(amount) {
    return this.cash >= amount;
  }

  summary() {
    return {
      cash: this.cash,
      reputation: Math.round(this.reputation),
      ridesToday: this.ridesToday,
      earnedToday: this.earnedToday,
      spentToday: this.spentToday,
      lastRideQuality: this.lastRideQuality
    };
  }
}
