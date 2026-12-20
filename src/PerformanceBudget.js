/**
 * Phase 2 — runtime performance budgets by graphics preset + device class.
 */
export function isMobileDevice() {
  return (
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
    (typeof window !== 'undefined' && window.innerWidth < 900)
  );
}

/** @param {'high'|'balanced'|'fast'} mode */
export function getBudget(mode = 'balanced') {
  const mob = isMobileDevice();
  const m = mode === 'high' || mode === 'fast' ? mode : 'balanced';

  if (m === 'fast') {
    return {
      mode: 'fast',
      mobile: mob,
      dprCap: mob ? 1.0 : 1.15,
      traffic: mob ? 3 : 5,
      peds: mob ? 3 : 6,
      kenney: mob ? 4 : 8,
      roadside: mob ? 8 : 14,
      landmarksVisible: false,
      shadow: false,
      updateEvery: 2, // skip some systems every other frame
      glbTimeoutMs: 10000
    };
  }
  if (m === 'high') {
    return {
      mode: 'high',
      mobile: mob,
      dprCap: mob ? 1.75 : 2.0,
      traffic: mob ? 6 : 12,
      peds: mob ? 6 : 12,
      kenney: mob ? 8 : 14,
      roadside: mob ? 12 : 28,
      landmarksVisible: true,
      shadow: !mob,
      updateEvery: 1,
      glbTimeoutMs: 16000
    };
  }
  // balanced
  return {
    mode: 'balanced',
    mobile: mob,
    dprCap: mob ? 1.35 : 1.6,
    traffic: mob ? 4 : 8,
    peds: mob ? 4 : 8,
    kenney: mob ? 6 : 10,
    roadside: mob ? 10 : 18,
    landmarksVisible: !mob,
    shadow: false,
    updateEvery: 1,
    glbTimeoutMs: 12000
  };
}

export function applyBudgetToManagers(budget, mgrs = {}) {
  const { trafficManager, pedestrianManager, kenneyProps, roadsideLife } = mgrs;
  try {
    if (trafficManager) trafficManager.maxVehicles = budget.traffic;
  } catch (e) {}
  try {
    if (pedestrianManager) pedestrianManager.maxPeds = budget.peds;
  } catch (e) {}
  try {
    if (kenneyProps) kenneyProps.maxProps = budget.kenney;
  } catch (e) {}
  try {
    if (roadsideLife) roadsideLife.maxProps = budget.roadside;
  } catch (e) {}
  window.__kanoBudget = budget;
}

/** Lightweight FPS sampler */
export function createFpsProbe() {
  let frames = 0;
  let last = performance.now();
  let fps = 60;
  return {
    tick() {
      frames++;
      const now = performance.now();
      if (now - last >= 1000) {
        fps = frames;
        frames = 0;
        last = now;
        window.__kanoFps = fps;
      }
      return fps;
    },
    get fps() {
      return fps;
    }
  };
}
