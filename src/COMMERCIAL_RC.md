# KANO KEKE 1.0.0-rc1 — Commercial Release Candidate

## Product freeze (what ships)
- **Fantasy:** Drive a NAPEP in Kano — board passengers, drop fares, manage fuel, survive KAROTA.
- **Renderer:** Three.js / WebGL, local vendor, no paid CDN assets.
- **Models:** GLB only for player traffic peds. No box placeholders for vehicles/people.
- **Controls:** Keyboard + mobile (accel / brake / steer / horn).
- **Modes:** Career, Free Roam, Time Attack, Match Drop, Potholes, Fuel Challenge, Naija, Race.
- **Graphics:** High / Balanced / Fast (saved).

## Out of scope for RC1 (do not block release)
- Multiplayer, accounts/login, paid assets, native app stores, full open world, AI voice packs.

## Must-pass QA (phone + desktop)

### Boot
- [ ] Page loads without white screen
- [ ] Badge or footer shows **1.0.0-rc1**
- [ ] Intro can be skipped; menu usable
- [ ] **ENTER KANO · START SHIFT** starts driving within ~3s

### Assets
- [ ] Chip shows `keke …ms` (not fail)
- [ ] Chip shows `traffic N` with N ≥ 1 (ideally ≥ 3)
- [ ] Chip shows `pax` / `peds` if pedestrian.glb present
- [ ] Console: no flood of 404 on `/assets/models/*.glb`
- [ ] **No yellow box cars** as traffic

### Drive
- [ ] Accel moves forward; speed HUD increases
- [ ] Brake stops; hold brake reverses with cue
- [ ] Left / right match lean and movement
- [ ] No continuous auto-steer to one side
- [ ] No double-speed (frame gate)

### Loop
- [ ] Green pads appear; slow to board
- [ ] Gold pads for drop; fare increases cash
- [ ] Fuel decreases over time; low fuel tip possible
- [ ] Pause / resume works

### Performance
- [ ] Graphics **Balanced** or **Fast** playable on mid Android
- [ ] **High** OK on stronger phones
- [ ] No multi-second freeze after Start

## Deploy checklist
1. Copy RC zip files into repo `src/` (+ `index.html` if included)
2. Confirm GitHub has **binary** GLBs under `public/assets/models/` (not LFS pointer text)
3. Vercel redeploy production
4. Hard refresh (or clear site data once)
5. Run QA above on one Android phone + one desktop

## Live debug
```js
window.__kanoRC
// { version, loaded, traffic, time }
```

## Known limits (document for players)
- Heavy GLBs may take several seconds on slow networks (timed in chip).
- If traffic = 0, models did not load — check hosting paths.
- Flyovers are procedural (Sketchfab flyover GLBs disabled for stability).
