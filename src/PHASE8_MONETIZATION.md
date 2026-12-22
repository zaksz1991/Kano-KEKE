# Phase 8 — Monetization (cosmetics only)

## Rules
- No pay-to-win: no speed, fuel, lives, XP, or fare multipliers for sale
- Soft ₦ from gameplay can buy some paints/plates
- Premium coins reserved for seasonal wraps (IAP not wired in this build)

## API
```js
window.__kanoCosmetics.listShop()
window.__kanoCosmetics.buyWithSoft('paint_green', console.log)
window.__kanoCosmetics.equip('paint_green')
window.__kanoPricingNotes
```

## Roadmap
- Route packs / landmark packs (content, not power)
- Sponsor billboard slots (non-intrusive)
- Real IAP adapter later behind `priceCoins` only

## Suggested coin packs (guidance only)
| Pack | Coins | ~₦ |
|------|-------|----|
| Starter | 100 | 500 |
| Driver | 350 | 1500 |
| Street Legend | 900 | 3500 |
