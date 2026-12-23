import { applyKekePaint } from './KekePaintApplier.js';
/**
 * Phase 8 — Cosmetics-only monetization catalog (no pay-to-win).
 * All entries are visual / identity. No cash multipliers, no lives, no XP boosts for sale.
 */

export const CURRENCY = {
  /** Soft currency earned in-game */
  NGN_SOFT: 'soft_naira',
  /** Optional premium cosmetic tokens (future IAP) */
  KEKE_COINS: 'keke_coins'
};

/**
 * @typedef {{ id: string, name: string, type: 'paint'|'skin'|'plate'|'horn'|'seasonal',
 *   priceSoft: number, priceCoins: number, unlockLevel?: number, seasonal?: boolean,
 *   description: string }} CatalogItem
 */

/** @type {CatalogItem[]} */
export const COSMETIC_CATALOG = [
  {
    id: 'paint_standard_yellow',
    name: 'Standard Yellow',
    type: 'paint',
    priceSoft: 0,
    priceCoins: 0,
    description: 'Default Kano NAPEP yellow'
  },
  {
    id: 'paint_green',
    name: 'Street Green',
    type: 'paint',
    priceSoft: 3500,
    priceCoins: 40,
    unlockLevel: 2,
    description: 'Deep green body — earned or cosmetic shop'
  },
  {
    id: 'paint_blue',
    name: 'Night Blue',
    type: 'paint',
    priceSoft: 5000,
    priceCoins: 55,
    unlockLevel: 4,
    description: 'Blue bodywork'
  },
  {
    id: 'paint_ruffneck_black',
    name: 'RuffNeck Black',
    type: 'paint',
    priceSoft: 8000,
    priceCoins: 90,
    description: 'Matte black premium look'
  },
  {
    id: 'skin_chrome_trim',
    name: 'Chrome Trim',
    type: 'skin',
    priceSoft: 6000,
    priceCoins: 70,
    description: 'Shiny metal accents only — no gameplay effect'
  },
  {
    id: 'plate_kano_01',
    name: 'Plate KN-01',
    type: 'plate',
    priceSoft: 1500,
    priceCoins: 20,
    description: 'Vanity plate style'
  },
  {
    id: 'horn_classic',
    name: 'Classic Horn',
    type: 'horn',
    priceSoft: 0,
    priceCoins: 0,
    description: 'Default horn'
  },
  {
    id: 'horn_sallah',
    name: 'Sallah Horn',
    type: 'horn',
    priceSoft: 2500,
    priceCoins: 30,
    seasonal: true,
    description: 'Festive horn tone (seasonal)'
  },
  {
    id: 'seasonal_sallah_wrap',
    name: 'Sallah Wrap 2026',
    type: 'seasonal',
    priceSoft: 0,
    priceCoins: 120,
    seasonal: true,
    description: 'Limited seasonal body wrap — cosmetic only'
  }
];

export const ROUTE_DLC_ROADMAP = [
  { id: 'route_pack_sabon', name: 'Sabon Gari Night Markets', type: 'route_pack', status: 'planned' },
  { id: 'route_pack_airport', name: 'Airport Express Lanes', type: 'route_pack', status: 'planned' },
  { id: 'landmark_pack_emir', name: 'Emirate Landmarks Pack', type: 'landmark_pack', status: 'planned' }
];

export const SPONSOR_SLOTS = [
  { id: 'billboard_left_01', name: 'Roadside billboard L1', placement: 'roadside', notes: 'Brand partnership ready' },
  { id: 'billboard_right_01', name: 'Roadside billboard R1', placement: 'roadside', notes: 'Brand partnership ready' },
  { id: 'start_splash', name: 'Start menu partner badge', placement: 'ui', notes: 'Optional non-intrusive' }
];

/** Suggested retail (not auto-charged — framework only) */
export const PRICING_NOTES = {
  soft_to_coins_hint: 'Earn soft ₦ in-game; coins reserved for pure cosmetics / seasonal',
  recommended_coin_packs: [
    { coins: 100, naira_estimate: 500, label: 'Starter' },
    { coins: 350, naira_estimate: 1500, label: 'Driver' },
    { coins: 900, naira_estimate: 3500, label: 'Street Legend' }
  ],
  rules: [
    'No speed, fuel, lives, XP, or fare multipliers for sale',
    'Cosmetics and optional route art packs only',
    'Daily/weekly rewards remain free'
  ]
};

export class CosmeticInventory {
  static KEY = 'kano_keke_cosmetics_v1';

  constructor() {
    this.owned = this._load();
    // Always own defaults
    for (const id of ['paint_standard_yellow', 'horn_classic']) {
      this.owned[id] = this.owned[id] || { ownedAt: Date.now(), source: 'default' };
    }
    this.equipped = this._loadEquip();
    window.__kanoCosmetics = this;
  }

  _load() {
    try {
      return JSON.parse(localStorage.getItem(CosmeticInventory.KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  _loadEquip() {
    try {
      return JSON.parse(localStorage.getItem(CosmeticInventory.KEY + '_eq') || '{}');
    } catch (e) {
      return { paint: 'paint_standard_yellow', horn: 'horn_classic' };
    }
  }

  _save() {
    try {
      localStorage.setItem(CosmeticInventory.KEY, JSON.stringify(this.owned));
      localStorage.setItem(CosmeticInventory.KEY + '_eq', JSON.stringify(this.equipped));
    } catch (e) {}
  }

  owns(id) {
    return !!this.owned[id];
  }

  /**
   * Soft-currency purchase only in this build (no real IAP gateway).
   */
  buyWithSoft(id, hudCallback) {
    const item = COSMETIC_CATALOG.find((x) => x.id === id);
    if (!item) return { ok: false, msg: 'Unknown item' };
    if (this.owns(id)) return { ok: false, msg: 'Already owned' };
    if (item.priceSoft <= 0 && item.priceCoins > 0) {
      return { ok: false, msg: 'Premium cosmetic — coins (IAP) not wired in this build' };
    }
    const eco = window.__kanoEconomy;
    if (!eco || eco.cash < item.priceSoft) {
      return { ok: false, msg: `Need ₦${item.priceSoft}` };
    }
    const spent = eco.spend(item.priceSoft, 'cosmetic:' + id);
    if (!spent.ok) return { ok: false, msg: 'Not enough cash' };
    this.owned[id] = { ownedAt: Date.now(), source: 'soft' };
    this._save();
    hudCallback?.({ msg: `🛍 Owned: ${item.name}` });
    return { ok: true, item };
  }

  equip(id) {
    const item = COSMETIC_CATALOG.find((x) => x.id === id);
    if (!item || !this.owns(id)) return false;
    if (item.type === 'paint' || item.type === 'seasonal' || item.type === 'skin') {
      this.equipped.paint = id;
      try {
        applyKekePaint(window.__kanoKekeGroup, id);
      } catch (e) {}
    } else if (item.type === 'horn') {
      this.equipped.horn = id;
    } else if (item.type === 'plate') {
      this.equipped.plate = id;
    }
    this._save();
    return true;
  }

  listShop() {
    return COSMETIC_CATALOG.map((item) => ({
      ...item,
      owned: this.owns(item.id),
      equipped:
        this.equipped.paint === item.id ||
        this.equipped.horn === item.id ||
        this.equipped.plate === item.id
    }));
  }
}
