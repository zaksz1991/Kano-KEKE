# Phase 10 — Commercial launch readiness

**Product:** KANO KEKE (Kano Run / NAPEP life-sim)  
**Stack:** Three.js + Vite → Vercel  
**Date:** 2026-12-23  

---

## 1. Lighthouse-oriented targets (self-audit)

| Category | Target | Estimated now | Notes |
|----------|--------|---------------|-------|
| Performance | 95+ | **Unknown live** — measure on Vercel | Depends on GLB weight + device; Phase 2 budgets help |
| Accessibility | 95+ | **~70–85** | Phase 9 UI/a11y; canvas game limits SR score |
| SEO | 100 | **~90–95** | Phase 1 robots/sitemap/OG/JSON-LD; prefer PNG og:image |
| Best Practices | 100 | **~85–95** | HTTPS on Vercel; avoid mixed content; no secrets in client |

**Action:** Run Chrome Lighthouse on production URL after deploy; paste scores into release notes.

---

## 2. SEO audit

| Item | Status |
|------|--------|
| robots.txt | Present |
| sitemap.xml | Present |
| Canonical | Present |
| Meta description + keywords | Present |
| Open Graph | Present |
| Twitter card | Present |
| JSON-LD VideoGame + Organization | Present |
| og:image PNG 1200×630 | **Recommended** (SVG may fail some WhatsApp clients) |
| Search Console sitemap submit | **Owner action** |

---

## 3. Accessibility audit

| Item | Status |
|------|--------|
| Zoom allowed | Yes (Phase 9) |
| Focus visible | Yes |
| Touch ≥48px menu | Yes |
| Drive pads large | Yes |
| A11y panel (contrast / CB / large UI) | Yes |
| Keyboard drive + P pause | Yes |
| Full screen-reader gameplay | **No** (WebGL limit) |
| Color-only mission cues | Partially mitigated |

---

## 4. Performance audit

| Item | Status |
|------|--------|
| Graphics LOW/MED/HIGH/ULTRA | Yes |
| Spawn budgets | Yes (`PerformanceBudget`) |
| Mobile DPR caps | Yes |
| Frustum on traffic | Yes |
| FPS probe `__kanoFps` | Yes |
| GLB compression pipeline (Draco/meshopt) | **Not done** — blocker for heavy phones |
| CI check GLB HTTP 200 | **Not done** — recommended |

---

## 5. Security audit

| Item | Status |
|------|--------|
| No server secrets in frontend | Keep it that way |
| localStorage economy/progress | Client-trust only (expected for offline game) |
| XSS via HUD banners | Prefer textContent; audit any remaining innerHTML |
| Dependency audit | Run `npm audit` on release branch |
| HTTPS | Vercel default |

---

## 6. Analytics

| Item | Status |
|------|--------|
| Backend tracker stubs | Present in repo — wire only if privacy policy ready |
| Recommended | Vercel Analytics or Plausible (cookieless) for launch |
| Events to track | start_shift, dropoff, crash, daily_claim, graphics_mode |

---

## 7. Deployment checklist

- [ ] Production domain confirmed (`kano-keke.vercel.app` or custom)
- [ ] `public/robots.txt` and `/sitemap.xml` return plain files (not SPA HTML)
- [ ] All critical GLBs return **200** (`keke`, `pedestrian`, cars, okada)
- [ ] Hard refresh: Start Shift works offline of unpaid APIs
- [ ] Graphics **Fast** playable on a mid Android
- [ ] Daily reward claims once per day only
- [ ] Social share preview tested (FB debugger / WhatsApp)
- [ ] Favicon + title correct
- [ ] No console errors on cold load (404 GLBs fixed)
- [ ] Legal: privacy note if analytics enabled

---

## 8. Blockers before “commercial” claim

| Severity | Blocker |
|----------|---------|
| **Critical** | Live GLB 404/empty world on production |
| **Critical** | Unplayable FPS on target phones with HIGH |
| **High** | Missing PNG `og-image` for reliable shares |
| **High** | No measured Lighthouse/FPS numbers in hand |
| **Medium** | main.js size / maintainability |
| **Medium** | Economy/progress fully client-side (cheatable — OK for soft launch) |

---

## 9. Launch readiness score

| Pillar | Score (0–10) | Weight |
|--------|--------------|--------|
| Core loop playable | 7 | High |
| Assets reliable | 5–8* | Critical (*depends on live host) |
| Performance path | 7 | High |
| SEO foundation | 9 | Medium |
| A11y foundation | 7 | Medium |
| Retention systems | 7 | Medium |
| Monetization (fair) | 6 | Low at launch |
| Ops / measurement | 5 | High |

**Composite estimate: ~6.5–7.5 / 10** for **soft commercial launch** if GLBs are healthy and Fast mode holds ~30 FPS on mid Android.

Not yet **10/10 polished commercial** without asset pipeline + live metrics.

---

## 10. Release notes (template)

### KANO KEKE — RC launch notes

**Highlights**
- 3D NAPEP driving in Kano-inspired routes
- Passengers, fares, fuel, KAROTA systems
- Graphics presets for phones
- Daily reward, XP/levels, cosmetics catalog (no P2W)
- SEO + accessibility foundations

**Known issues**
- Heavy GLBs may slow first load
- Screen readers cannot fully play the 3D scene
- Client-side saves can be reset by clearing site data

**Credits**
- Hassan Zakariya (@iamzaksz)

---

## 11. Owner actions (this week)

1. Deploy Phases 1–9 files to production  
2. Verify `/robots.txt`, `/sitemap.xml`, GLB 200s  
3. Export **og-image.png** 1200×630 and update meta  
4. Lighthouse + 60s FPS log on one low and one mid phone  
5. Submit sitemap in Search Console  
