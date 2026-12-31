import * as THREE from 'three';
import { AssetManager } from './AssetManager.js';
import { setupKanoAtmosphere, updateAtmosphereByTime, setPrayerAmbient } from './KanoAtmosphere.js';
import { setupPostProcessing } from './KanoPostProcessor.js';
import { KekePhysicsController } from './KekePhysicsController.js';
import { KekeCameraRig } from './KekeCameraRig.js';
import { InfiniteRoadSystem } from './InfiniteRoadSystem.js';
import { PassengerManager } from './PassengerManager.js';
import { FuelManager } from './FuelManager.js';
import { KekeMaintenanceEngine } from './KekeMaintenanceEngine.js';
import { DynamicTrafficManager } from './DynamicTrafficManager.js';
import { PoliceCheckpointEngine } from './PoliceCheckpointEngine.js';
import { KanoAudioEngine } from './KanoAudioEngine.js';
import { KanoLandmarkManager } from './KanoLandmarkManager.js';
import { CharacterSelectionManager } from './CharacterSelectionManager.js';
import { GameFlowManager } from './GameFlowManager.js';
import { PedestrianManager } from './PedestrianManager.js';
import { KanoParticleSystem } from './KanoParticleSystem.js';
import { KanoWeatherManager } from './KanoWeatherManager.js';
import { SaveSystem } from './SaveSystem.js';
import { setupMobileControls } from './MobileTouchControls.js';
import { KANO_ROUTES } from './KanoRoutesData.js';
import { KekeCustomizer } from './KekeCustomizer.js';
import { PrayerTimeManager } from './PrayerTimeManager.js';
import { DailySettlementManager } from './DailySettlementManager.js';
import { MissionManager } from './MissionManager.js';
import { KekeCollisionSystem } from './KekeCollisionSystem.js';
import { MissionBoardUI } from './MissionBoardUI.js';
import { KekeSeatOccupancy } from './KekeSeatOccupancy.js';
import { DashHUD } from './DashHUD.js';
import { KanoRoadsideLife } from './KanoRoadsideLife.js';
import { KenneyRoadProps } from './KenneyRoadProps.js';
import { fitModel } from './GlbGroundFit.js';
import { getBudget, applyBudgetToManagers, createFpsProbe } from './PerformanceBudget.js';
import { StreetAmbience } from './StreetAmbience.js';
import { EconomyLoop } from './EconomyLoop.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { CosmeticInventory, COSMETIC_CATALOG, PRICING_NOTES } from './MonetizationCatalog.js';
import { setupAccessibility } from './AccessibilityManager.js';
import { applyKekePaint } from './KekePaintApplier.js';
import { KanoFlyoverSystem } from './KanoFlyoverSystem.js';
import { FuelStationSystem } from './FuelStationSystem.js';
import { ElectricBatterySystem } from './ElectricBatterySystem.js';
import { ProximityRadar } from './ProximityRadar.js';
import { HighScoreBoard } from './HighScoreBoard.js';
import { PauseMenu } from './PauseMenu.js';
import { DriverFatigueSystem } from './DriverFatigueSystem.js';
import { AchievementSystem } from './AchievementSystem.js';
import { FirstShiftTutorial } from './FirstShiftTutorial.js';
import { StreetEventSystem } from './StreetEventSystem.js';
import { NearMissSystem } from './NearMissSystem.js';
import { HausaVoiceBank } from './HausaVoiceBank.js';
import { KekeSignalLights } from './KekeSignalLights.js';
import { KekeHeadlights } from './KekeHeadlights.js';
document.title = 'KANO KEKE';

// CapsuleGeometry polyfill for older three builds
if (!THREE.CapsuleGeometry) {
  THREE.CapsuleGeometry = class extends THREE.CylinderGeometry {
    constructor(r = 0.25, len = 0.8) {
      super(r, r, len + r * 2, 8);
    }
  };
}

// ---------- Renderer ----------
const canvas = document.getElementById('webgl-canvas') || document.createElement('canvas');
if (!canvas.id) { canvas.id = 'webgl-canvas'; document.body.prepend(canvas); }
const scene = new THREE.Scene();
try {
  const _mobFog = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
  // Longer fog range = clearer mid-distance (less muddy wash)
  scene.fog = new THREE.Fog(0x87b5d9, _mobFog ? 80 : 110, _mobFog ? 220 : 300);
} catch (e) {}

// Baseline lights so GLBs are never pure black
try {
  const hemi = new THREE.HemisphereLight(0xb1e1ff, 0xb97a20, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff5e0, 1.15);
  sun.position.set(30, 50, 20);
  sun.castShadow = false; // enabled only on Graphics High (desktop)
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 120;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  scene.add(sun);
  window.__kanoSun = sun;
} catch (e) {}

const camera = new THREE.PerspectiveCamera(
  (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900) ? 50 : 55,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);
window.__kanoCamFovSet = true;
const _isMob = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
const renderer = new THREE.WebGLRenderer({
  canvas,
  // Light AA helps UI/edges; DPR handles most sharpness on phones
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
  alpha: false
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, _isMob ? 1.5 : 1.75));
renderer.toneMappingExposure = 1.35;
try {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
} catch (e) {}

function __kanoApplyGraphics(mode) {
  try {
    const mob = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
    const dpr = window.devicePixelRatio || 1;
    let ratio = 1.25;
    let tier = mode || 'balanced';
    if (tier !== 'fast' && tier !== 'high' && tier !== 'ultra') tier = 'balanced';

    window.__kanoWantBloom = tier === 'ultra' && !mob;

    if (tier === 'high' || tier === 'ultra') {
      ratio = Math.min(dpr, mob ? 1.75 : 2.0);
      window.__kanoLowQuality = false;
      renderer.toneMappingExposure = 1.22;
      try {
        renderer.shadowMap.enabled = !mob;
        if (renderer.shadowMap.enabled) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        if (window.__kanoSun) window.__kanoSun.castShadow = !mob;
      } catch (e) {}
      try {
        scene.fog = new THREE.Fog(0x9fd4f5, mob ? 90 : 130, mob ? 240 : 360);
      } catch (e) {}
    } else if (tier === 'fast') {
      ratio = Math.min(dpr, mob ? 1.0 : 1.15);
      window.__kanoLowQuality = true;
      renderer.toneMappingExposure = 1.3;
      try {
        renderer.shadowMap.enabled = false;
        if (window.__kanoSun) window.__kanoSun.castShadow = false;
      } catch (e) {}
      try {
        scene.fog = new THREE.Fog(0x87b5d9, 55, 150);
      } catch (e) {}
    } else {
      tier = 'balanced';
      ratio = Math.min(dpr, mob ? 1.35 : 1.6);
      window.__kanoLowQuality = false;
      renderer.toneMappingExposure = 1.22;
      try {
        renderer.shadowMap.enabled = false;
        if (window.__kanoSun) window.__kanoSun.castShadow = false;
      } catch (e) {}
      try {
        scene.fog = new THREE.Fog(0x9fd4f5, mob ? 80 : 120, mob ? 220 : 320);
      } catch (e) {}
    }

    try {
      const budgetMode = tier === 'ultra' ? 'high' : tier;
      const budget = getBudget(budgetMode);
      ratio = Math.min(dpr, budget.dprCap);
      applyBudgetToManagers(budget, {
        trafficManager: typeof trafficManager !== 'undefined' ? trafficManager : window.__kanoTraffic,
        pedestrianManager: typeof pedestrianManager !== 'undefined' ? pedestrianManager : window.__kanoPeds,
        kenneyProps: window.__kanoKenney,
        roadsideLife: typeof roadsideLife !== 'undefined' ? roadsideLife : null
      });
      if (budget.mode === 'fast') window.__kanoLowQuality = true;
    } catch (e) {
      console.warn('budget', e);
    }

    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    try {
      if (typeof composer !== 'undefined' && composer?.setSize) {
        composer.setSize(window.innerWidth, window.innerHeight);
      }
    } catch (e) {}
    try { localStorage.setItem('kano_graphics_v1', tier); } catch (e) {}
    window.__kanoGraphics = tier;
    try {
      if (typeof showBanner === 'function') {
        const b = window.__kanoBudget;
        showBanner(
          'Graphics: ' + String(tier).toUpperCase() +
          ' · DPR ' + ratio.toFixed(2) +
          (window.__kanoWantBloom ? ' · bloom' : '') +
          (b ? ' · cars' + b.traffic : '') +
          (mob ? ' · mobile' : '')
        );
      }
    } catch (e) {}
  } catch (e) {
    console.warn('graphics', e);
  }
}

window.__kanoApplyGraphics = __kanoApplyGraphics;
try {
  const savedG = localStorage.getItem('kano_graphics_v1') || 'balanced';
  const gsel = document.getElementById('graphics-select');
  if (gsel) gsel.value = savedG;
  __kanoApplyGraphics(savedG);
  gsel?.addEventListener('change', () => __kanoApplyGraphics(gsel.value));
} catch (e) {}


try { setupKanoAtmosphere(scene, renderer); } catch (e) { console.warn('atmosphere', e); }
const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
let composer = { render: () => renderer.render(scene, camera), setSize: (w,h) => renderer.setSize(w,h) };
if (!isMobile) {
  try { composer = setupPostProcessing(renderer, scene, camera); } catch (e) { console.warn('composer', e); }
}
if (isMobile) {
  renderer.shadowMap.enabled = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.far = 140;
  camera.updateProjectionMatrix();
  // Prefer low power
  window.__kanoLowQuality = true;
}

// ---------- Shared state ----------
const assetManager = new AssetManager();
  const startBtn = document.getElementById('start-game-btn');
  if (startBtn) {
    startBtn.disabled = false;
    startBtn.style.opacity = '1';
    startBtn.textContent = 'Start Shift';
  }

const saved = SaveSystem.loadGame();
const charSelect = new CharacterSelectionManager();
const input = { throttle: 0, steering: 0, horn: false };
const keys = {};
let gameStarted = false;
let isHornActive = false;
let paused = false;
window.timeInMinutes = 10 * 60 + 30; // 10:30 AM – bright Kano day like photo

// ---------- Early start (works even if bootstrap still loading) ----------
window.__kanoStartQueued = false;
window.__kanoClaimDaily = null;
window.__kanoCash = 1500;
window.__kanoBanked = 0;
try {
  const sv0 = JSON.parse(localStorage.getItem('kano_run_save_v2') || '{}');
  window.__kanoBanked = sv0.banked || sv0.savings || 0;
} catch (e) {}

window.__kanoSavings = 0;
window.__kanoStreak = 0;

try {
  const sv = JSON.parse(localStorage.getItem('kano_run_save_v2') || '{}');
  window.__kanoSavings = sv.savings || 0;
} catch (e) {}


window.__kanoStartShift = null;
window.__kanoStartQueued = false;
function __tryStartShift() {
  try { hideLoading(); } catch (e) {}
  if (typeof window.__kanoStartShift === 'function') {
    try {
      window.__kanoStartShift();
      return true;
    } catch (err) {
      console.error('start', err);
      showBanner('Start error — ' + (err && err.message ? err.message : 'retry'));
      return true; // don't keep polling forever
    }
  }
  return false;
}
document.getElementById('start-game-btn')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  const btn = document.getElementById('start-game-btn');
  if (btn) { btn.disabled = false; btn.textContent = 'Start Shift'; }
  if (__tryStartShift()) return;
  window.__kanoStartQueued = true;
  showBanner('Starting…');
  let n = 0;
  const id = setInterval(() => {
    n++;
    if (__tryStartShift()) {
      clearInterval(id);
      window.__kanoStartQueued = false;
      return;
    }
    if (n >= 60) {
      clearInterval(id);
      showBanner('Still loading — tap Start Shift again');
      if (btn) { btn.disabled = false; btn.textContent = 'Start Shift'; }
    }
  }, 100);
});


// ---------- Title credit ----------
  (function brandAishat() {
    if (document.getElementById('kano-title-credit')) return;
    const el = document.createElement('div');
    el.id = 'kano-title-credit';
    el.style.cssText =
      'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:120;pointer-events:none;' +
      'font:800 11px/1.2 system-ui,sans-serif;letter-spacing:2px;color:#ffcc00;' +
      'text-shadow:0 0 8px rgba(0,0,0,0.9),0 1px 2px #000;background:rgba(0,0,0,0.45);' +
      'padding:4px 12px;border-radius:999px;border:1px solid rgba(255,204,0,0.5);';
    el.textContent = 'KANO KEKE';
    document.body.appendChild(el);
  })();

  // ---------- Early menu UI ----------

  // Daily reward – bind EXISTING button (index.html already has it)
  (function bindDailyReward() {
    const menuBtns = document.querySelector('.menu-buttons');
    let b = document.getElementById('daily-claim-btn');
    if (!b && menuBtns) {
      b = document.createElement('button');
      b.id = 'daily-claim-btn';
      b.className = 'btn-menu';
      b.textContent = 'Daily Reward';
      menuBtns.insertBefore(b, menuBtns.firstChild || null);
    }
    if (!b || b.dataset.bound === '1') return;
    b.dataset.bound = '1';
    const handler = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.__kanoClaimDaily === 'function') {
        window.__kanoClaimDaily();
      } else {
        // Before bootstrap: only claim if not already claimed today (localStorage)
        try {
          const raw = localStorage.getItem('kano_run_save_v2');
          const prev = raw ? JSON.parse(raw) : {};
          // WAT calendar day (UTC+1) so claim resets at midnight Kano time
          const watDay = (ts) => {
            const d = new Date(ts + 3600000); // +1h
            return d.getUTCFullYear() + '-' + d.getUTCMonth() + '-' + d.getUTCDate();
          };
          if (prev.lastDailyClaim && watDay(prev.lastDailyClaim) === watDay(Date.now())) {
            b.textContent = 'ALREADY CLAIMED';
            b.disabled = true;
            showBanner('Daily already claimed today (WAT)');
            return;
          }
          const amt = 1500;
          const cash = (prev.cash || window.__kanoCash || 1500) + amt;
          const claimAt = Date.now();
          localStorage.setItem('kano_run_save_v2', JSON.stringify({
            ...prev,
            cash,
            lastDailyClaim: claimAt,
            updatedAt: claimAt
          }));
          window.__kanoCash = cash;
          window.__kanoDailyPending = 0; // already saved
          b.textContent = 'CLAIMED +₦' + amt;
          b.style.background = '#2e7d32';
          showBanner('🎁 Daily reward +₦' + amt);
          let chip = document.getElementById('menu-cash-chip');
          if (!chip && menuBtns) {
            chip = document.createElement('div');
            chip.id = 'menu-cash-chip';
            chip.style.cssText = 'color:#4caf50;font-weight:900;font-size:16px;margin:6px 0;';
            menuBtns.prepend(chip);
          }
          if (chip) chip.textContent = 'CASH ₦' + cash;
        } catch (err) {
          showBanner('Daily claim failed — try again after load');
        }
      }
    };
    b.addEventListener('click', handler);
    b.addEventListener('touchend', handler, { passive: false });
  })();


(function addControlsLegend() {
  if (document.getElementById('controls-legend')) return;
  const menu = document.getElementById('main-menu-overlay');
  if (!menu) return;
  const el = document.createElement('div');
  el.id = 'controls-legend';
  el.style.cssText = 'margin:8px 16px 0;padding:10px 12px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,204,0,0.3);border-radius:10px;color:#ccc;font:11px/1.5 system-ui;max-width:320px;';
  el.innerHTML = `<div style="color:#ffcc00;font-weight:800;margin-bottom:4px;">CONTROLS</div>
    ACCEL / BRAKE · Steer ◀ ▶ · HORN<br/>
    Hold ACCEL to skip intro · Slow near people to pick up<br/>
    <span style="color:#80deea;">R</span> Radio · <span style="color:#80deea;">C</span> Garage · <span style="color:#80deea;">N</span> End shift · <span style="color:#80deea;">P</span> Pause`;
  const btns = menu.querySelector('.menu-buttons');
  if (btns) menu.insertBefore(el, btns);
  else menu.appendChild(el);
})();

(function wireMenu() {
  try {
  const routeSelect = document.getElementById('route-select');
  if (routeSelect && KANO_ROUTES && KANO_ROUTES.length) {
    const level = (() => {
      try {
        return JSON.parse(localStorage.getItem('kano_run_save_v2') || '{}').currentLevel || 1;
      } catch (e) {
        return 1;
      }
    })();
    // Keep HTML fallback routes if JS routes fail; only rebuild when we have data
    const prev = routeSelect.value;
    routeSelect.innerHTML = '';
    KANO_ROUTES.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r.id;
      const locked = (r.minLevel || 1) > level;
      opt.textContent = locked
        ? `🔒 ${r.name} (Lv${r.minLevel})`
        : `${r.name} · ₦${r.baseFare}+ · ${r.distanceKm}km`;
      opt.disabled = locked;
      routeSelect.appendChild(opt);
    });
    if (prev) routeSelect.value = prev;
  }
  try { charSelect.populateUI(); } catch (e) { console.warn('charSelect', e); }
  // Ensure keke select exists
  if (!document.getElementById('keke-select')) {
    const panel = document.querySelector('#selection-panel, .selection-panel');
    if (panel) {
      const wrap = document.createElement('div');
      wrap.innerHTML = `<div style="color:#00ffff;font-size:12px;margin-top:8px;">KEKE:</div>`;
      const sel = document.createElement('select');
      sel.id = 'keke-select';
      wrap.appendChild(sel);
      panel.appendChild(wrap);
      try { charSelect.populateUI(); } catch (e) {}
    }
  }
  } catch (e) { console.warn('wireMenu', e); }
})();

// Loading
function showLoading(msg, pct = 0) {
  let el = document.getElementById('loading-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loading-overlay';
    el.style.cssText = 'position:fixed;inset:0;background:#0a0a0f;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#ffcc00;font-family:system-ui,sans-serif;';
    el.innerHTML = `<div style="font-size:11px;letter-spacing:3px;color:#ffcc00;font-weight:800;margin-bottom:6px;">KANO KEKE</div>
      <div style="font-size:28px;font-weight:800;letter-spacing:3px;">Kano-KEKE</div>
      <div id="load-msg" style="font-size:14px;color:#00ffff;margin:14px 0;">${msg}</div>
      <div style="width:260px;height:6px;background:#222;border-radius:4px;overflow:hidden;">
        <div id="load-bar" style="width:${pct}%;height:100%;background:linear-gradient(90deg,#ffcc00,#ff9800);transition:width 0.25s;"></div>
      </div>
      <div style="font-size:11px;color:#666;margin-top:12px;">You can press Start Shift as soon as it unlocks</div>`;
    document.body.appendChild(el);
  } else {
    const m = document.getElementById('load-msg');
    const b = document.getElementById('load-bar');
    if (m) m.textContent = msg;
    if (b) b.style.width = `${pct}%`;
  }
}
function hideLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) { el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }
}
function saveShiftProgress() {
  try {
    if (typeof passengerManager === 'undefined') return;
    SaveSystem.saveGame({
      cash: passengerManager.dailyEarnings,
      currentLevel: missionManager?.level,
      xp: missionManager?.xp,
      highScore: missionManager?.highScore,
      lastDailyClaim: settlementManager?.lastDailyClaim
    });
  } catch (e) {}
}

window.showBanner = window.__kanoShowBanner = showBanner;
function showBanner(msg) {
  const textMsg = typeof msg === 'string' ? msg : (msg?.msg || '');
  if (!textMsg) return;
  window.__bannerQueue = window.__bannerQueue || [];
  // Dedupe identical / spam
  if (window.__bannerQueue[window.__bannerQueue.length - 1] === textMsg) return;
  if (window.__bannerQueue.length > 4) window.__bannerQueue.shift();
  window.__bannerQueue.push(textMsg);
  if (window.__bannerBusy) return;
  window.__bannerBusy = true;
  const pump = () => {
    const next = window.__bannerQueue.shift();
    if (!next) {
      window.__bannerBusy = false;
      return;
    }
    const banner = document.getElementById('notification-banner');
    const text = document.getElementById('banner-text');
    if (!banner || !text) {
      window.__bannerBusy = false;
      return;
    }
    text.textContent = next;
    banner.style.display = 'block';
    banner.style.opacity = '1';
    banner.style.transform = 'translateY(0)';
    clearTimeout(window.__bannerHide);
    window.__bannerHide = setTimeout(() => {
      banner.style.opacity = '0';
      banner.style.transform = 'translateY(-12px)';
      setTimeout(pump, 220);
    }, 2200);
  };
  pump();
}


window.__kanoShowTips = function showTipsForced() {
    localStorage.removeItem('kano_tips_seen');
    showFirstRunTips();
  };
  function showFirstRunTips() {
  if (localStorage.getItem('kano_tips_seen')) return;
  localStorage.setItem('kano_tips_seen', '1');
  const tips = [
    'Hold ACCEL to drive · BRAKE to stop / reverse',
    'GREEN pad = pick up · GOLD pad = drop off (almost stop)',
    'KAROTA: SLOW to clear · bolt and they chase',
    'R radio · M mechanic · U water cool · V/Y electric battery',
    'CNG/PMS blue or green canopy — SLOW to fill'
  ];
  let i = 0;
  const tick = () => {
    if (i >= tips.length) return;
    showBanner('💡 ' + tips[i]);
    i++;
    setTimeout(tick, 2800);
  };
  setTimeout(tick, 900);
}

// ---------- Bootstrap ----------
async function bootstrap() {
  // Playable ASAP – do not block Start Shift on every GLB
  if (startBtn) {
    startBtn.disabled = false;
    startBtn.style.opacity = '1';
    startBtn.textContent = 'Start Shift';
  }
  /* no long loading */
  hideLoading();

  // Keke group
  const kekeGroup = new THREE.Group();
  window.__kanoKekeGroup = kekeGroup;
  scene.add(kekeGroup);
  const tempBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.35, 2.5),
    new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.45, metalness: 0.2 })
  );
  tempBody.position.y = 0.75;
  tempBody.castShadow = true;
  kekeGroup.add(tempBody);

  // Ground comes from InfiniteRoadSystem chunks (Kano dual road) – no desert plane

  camera.position.set(0, 5, -12);
  camera.lookAt(0, 1, 5);

  // Load keke model (timeout)
  // NO GLB on start page – yellow procedural keke only (instant)
  let kekeModel = null;
  

  
  if (startBtn) {
    startBtn.disabled = false;
    startBtn.style.opacity = '1';
    startBtn.textContent = 'Start Shift';
  }
  hideLoading();

  // Systems
  const kekeController = new KekePhysicsController(kekeGroup);
  let signalLights = { update() {} };
  let headlights = { update() {} };
  try { signalLights = new KekeSignalLights(kekeGroup); } catch (e) {}
  try { headlights = new KekeHeadlights(kekeGroup); } catch (e) {}
  if (kekeModel) try { kekeController.bindWheels(kekeModel); } catch (e) {}
  // Apply driver/keke bonuses
  const driver = charSelect.getDriver();
  const kekeDef = charSelect.getKeke();
  kekeController.maxSpeed = 36 * (kekeDef.speed || 1) * (driver.speedBonus || 1);

  const cameraRig = new KekeCameraRig(camera, kekeGroup);
  const flow = new GameFlowManager(scene, camera, kekeGroup, kekeController, cameraRig);

  // PRE-ROAD start: earliest possible playable start
  window.__kanoStartShift = function earlyStartShift() {
    try {
      window.__kanoReady = true;
      hideLoading();
      gameStarted = true;
      window.__kanoDistBonus = 0;
      window.__kanoAllMissionsDone = false;
      window.__kanoDrops = 0;
      try {
        if (typeof missionManager !== 'undefined' && missionManager) {
          missionManager.lives = Math.max(3, missionManager.lives || 3);
        }
        if (typeof collisionSystem !== 'undefined' && collisionSystem?.repair) collisionSystem.repair();
      } catch (e) {}
      try {
        kekeGroup.position.set(3.8, 0, 0);
        kekeController.velocity = 0;
        kekeController.maxSpeed = 36;
      } catch (e) {}
      const menu = document.getElementById('main-menu-overlay');
      if (menu) menu.style.display = 'none';
      const mc = document.getElementById('mobile-controls-overlay');
      if (mc) mc.style.display = 'block';
      try {
        flow.state = 'DRIVING';
        flow.engineStarted = true;
        cameraRig.setMode?.('chase');
        cameraRig._snapToTarget?.();
      } catch (e) {
        camera.position.set(3.8, 4.2, -11.5);
        camera.lookAt(3.8, 1, 10);
      }
      
      try { window.__kanoApplyModels?.(); } catch (e) {}

      
      try {
        if (typeof missionManager !== 'undefined' && missionManager?.startShift) {
          const goals = missionManager.startShift('Kano');
          if (goals?.length && !window.__kanoFreeRoam) showBanner('Mission: ' + goals.map(g => g.label).join(' · '));
          if (window.__kanoFreeRoam) showBanner('Free Roam — drive Kano your way');
        }
      } catch (e) {}

      try {
        const rs = document.getElementById('route-select');
        const rn = document.getElementById('route-name-display');
        if (rs && rn && rs.options[rs.selectedIndex]) {
          rn.textContent = rs.options[rs.selectedIndex].text.split('·')[0].trim().slice(0, 28);
        }
      } catch (e) {}
      try {
        const dow = new Date(Date.now() + 3600000).getUTCDay(); // WAT approx
        window.__kanoMarketDay = (dow === 0 || dow === 5); // Sun/Fri
        if (window.__kanoMarketDay) {
          showBanner('🛒 Market day — fares +15%');
        }
      } catch (e) {}
      try {
        const dn = charSelect.getDriver?.()?.name || 'RuffNeck';
        const lv = missionManager?.level || 1;
        showBanner('🚗 ' + dn + ' · HAUSA Lv' + lv + ' · Hold ACCEL');
      } catch (e) {
        showBanner('🚗 Drive! Hold ACCEL');
      }
      window.__kanoStartQueued = false;
    } catch (err) {
      console.error(err);
      showBanner('Start error');
    }
  };
  if (window.__kanoStartQueued) {
    window.__kanoStartQueued = false;
    try { window.__kanoStartShift(); } catch (e) {}
  }

  // Earliest game loop (before traffic/passengers)
  if (!window.__kanoBootLoop) {
    window.__kanoBootLoop = true;
    window.__kanoBootClock = new THREE.Clock();
    const bootLoop = () => {
      requestAnimationFrame(bootLoop);
      if (typeof window.__kanoFullFrame === 'function') {
        try {
          const now = performance.now();
          if (now - (window.__kanoLastFrameTs || 0) < 8) return;
          window.__kanoLastFrameTs = now;
          window.__kanoFullFrame();
        } catch (e) {}
        return;
      }
      const delta = Math.min(window.__kanoBootClock.getDelta(), 0.05);
      if (!gameStarted) return;
      try {
        let throttle = Number(input.throttle) || 0;
        let steer = Number(input.steering) || 0;
        if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
        if (keys['KeyS'] || keys['ArrowDown']) throttle = -1;
        if (keys['KeyA'] || keys['ArrowLeft']) steer = -1;
        if (keys['KeyD'] || keys['ArrowRight']) steer = 1;
        if (Math.abs(steer) < 0.08) steer = 0;
      kekeController.setInput(throttle, steer);
        kekeController.update(delta);
      // Idle curb wait (kano-run)
      try {
        if ((kekeController.currentSpeed || 0) < 0.4) {
          window.__kanoIdleT = (window.__kanoIdleT || 0) + delta;
          if (window.__kanoIdleT > 6 && window.__kanoIdleT < 6.2) {
            showBanner('Waiting for passengers…');
          }
        } else {
          window.__kanoIdleT = 0;
        }
      } catch (e) {}
        cameraRig.update(delta, kekeController.currentSpeed);
        try { roadSystem?.update?.(kekeGroup.position.z); } catch (e) {}
        try { trafficManager?.update?.(delta, false); } catch (e) {}
        renderer.render(scene, camera);
      } catch (e) {}
    };
    bootLoop();
  }

  const roadSystem = new InfiniteRoadSystem(scene, assetManager);
  try { roadSystem.init(); } catch (e) { console.warn('road', e); }

  const landmarkManager = new KanoLandmarkManager(scene, assetManager);
  window.__kanoLandmarks = landmarkManager;

  const trafficManager = new DynamicTrafficManager(scene, kekeController, assetManager);
  window.__kanoTraffic = trafficManager;
  let pedestrianManager = new PedestrianManager(scene, kekeController, assetManager);
  window.__kanoPeds = pedestrianManager;
  if (isMobile) {
    trafficManager.maxVehicles = 5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    camera.far = 280;
    camera.updateProjectionMatrix();
  } else {
    trafficManager.maxVehicles = 9;
  }
  trafficManager.init(); /* GLB fleet after applyModels */

  const passengerManager = new PassengerManager(scene, kekeController, assetManager);
  window.__kanoPassengerRef = passengerManager;
  passengerManager.dailyEarnings = saved.cash ?? 1500;
  passengerManager.capacity = kekeDef.capacity || 3;

  // Preload in background so first Start is faster
  // RC_FORCE_MODELS — load ASAP and retry
  setTimeout(() => { try { window.__kanoApplyModels?.(); } catch (e) {} }, 200);
  setTimeout(() => { try { window.__kanoApplyModels?.(); } catch (e) {} }, 2000);
  setTimeout(() => { try { window.__kanoApplyModels?.(); } catch (e) {} }, 5000);

  
  // RC: one-tap asset health
  window.__kanoAssetHealth = async () => {
    try {
      showBanner('Checking GLBs…');
      const paths = [
        '/assets/models/keke.glb',
        '/assets/models/okada.glb',
        '/assets/models/traffic_vehicle.glb',
        '/assets/models/Mitsubishi_L200.glb',
        '/assets/models/pedestrian.glb',
        '/assets/models/women_in_hijab.glb',
        '/assets/models/Car.glb',
        '/assets/models/Taxi.glb',
        '/assets/models/SUV.glb',
        '/assets/models/police_car.glb'
      ];
      const ok = [];
      const bad = [];
      for (const p of paths) {
        const t0 = performance.now();
        try {
          let r = await fetch(p, { method: 'HEAD', cache: 'no-store' });
          // Some hosts block HEAD — fall back to GET range-ish
          if (!r.ok || r.status === 405) {
            r = await fetch(p, { method: 'GET', cache: 'no-store', headers: { Range: 'bytes=0-16' } });
          }
          const ms = Math.round(performance.now() - t0);
          const len = r.headers.get('content-length') || r.headers.get('Content-Length') || '';
          if (r.ok || r.status === 206) {
            ok.push(p.split('/').pop() + ' ' + ms + 'ms' + (len ? ' ' + Math.round(+len / 1024) + 'kb' : ''));
          } else bad.push(p.split('/').pop() + ' ' + r.status);
        } catch (e) {
          bad.push(p.split('/').pop() + ' ERR');
        }
      }
      const msg =
        'GLB OK ' + ok.length + '/' + paths.length +
        (ok.length ? ' · ' + ok.slice(0, 4).join(', ') : '') +
        (bad.length ? ' · FAIL ' + bad.slice(0, 3).join(', ') : '');
      showBanner(msg);
      console.log('[AssetHealth]', { ok, bad });
      try {
        window.__kanoRC = Object.assign({}, window.__kanoRC || {}, {
          healthOk: ok,
          healthBad: bad,
          healthAt: Date.now()
        });
      } catch (e) {}
    } catch (e) {
      showBanner('Asset check failed — see console');
      console.warn(e);
    }
  };
  try {
    document.getElementById('asset-health-btn')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.__kanoAssetHealth?.();
    });
  } catch (e) {}


  window.__kanoShowModelPanel = (lines) => {
    try {
      let el = document.getElementById('kano-model-panel');
      if (!el) {
        el = document.createElement('div');
        el.id = 'kano-model-panel';
        el.style.cssText = 'position:fixed;top:48px;left:8px;z-index:120;max-width:min(92vw,340px);max-height:40vh;overflow:auto;background:rgba(0,0,0,0.82);color:#b2ff59;font:700 11px/1.35 ui-monospace,monospace;padding:8px 10px;border-radius:10px;border:1px solid #33691e;pointer-events:none;';
        document.body.appendChild(el);
      }
      el.innerHTML = '<div style="color:#ffcc00;margin-bottom:4px">MODEL LOAD</div>' +
        (lines || []).map((l) => '<div>' + String(l).replace(/</g, '') + '</div>').join('');
      el.style.display = 'block';
      clearTimeout(window.__kanoModelPanelT);
      window.__kanoModelPanelT = setTimeout(() => {
        try { el.style.display = 'none'; } catch (e) {}
      }, 12000);
    } catch (e) {}
  };
window.__kanoApplyModels = async function applyModels() {
    if (window.__kanoModelsLoading) return;
    if (window.__kanoModelsDone && (window.__kanoRC?.traffic || 0) > 0) return;
    window.__kanoModelsLoading = true;
    try {
      let chip = document.getElementById('kano-load-chip');
      if (!chip) {
        chip = document.createElement('div');
        chip.id = 'kano-load-chip';
        chip.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:90;pointer-events:none;font:700 11px system-ui;color:#ffcc00;background:rgba(0,0,0,0.65);padding:6px 14px;border-radius:20px;';
        document.body.appendChild(chip);
      }
      chip.textContent = 'Loading 3D assets…';
      chip.style.display = 'block';
    } catch (e) {}

    try {
      assetManager.enableNetwork?.();
      assetManager.allowNetwork = true;
      const loaded = [];
      const _kekeT0 = performance.now();
      let km = null;
      for (const kp of [
        '/assets/models/keke.glb',
        '/assets/models/vehicles/keke.glb',
        '/assets/models/world/keke.glb'
      ]) {
        km = await assetManager.loadGLB(kp, { scale: 1, timeoutMs: 18000 });
        if (km) { console.log('[Keke] from', kp); break; }
      }
      const _kekeMs = Math.round(performance.now() - _kekeT0);
      console.log('[Keke] load', _kekeMs, 'ms', !!km);

      if (km) {
        while (kekeGroup.children.length) kekeGroup.remove(kekeGroup.children[0]);
        try {
          fitModel(km, { targetLength: 2.8, maxHeight: 2.2 });
        } catch (e) {}
        kekeGroup.add(km);
        try {
          const paintId = window.__kanoCosmetics?.equipped?.paint || 'paint_standard_yellow';
          applyKekePaint(kekeGroup, paintId);
        } catch (e) {}
        try {
          km.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(km);
          km.position.y -= box.min.y;
        } catch (e) {}
        loaded.push('keke ' + _kekeMs + 'ms');
      }
      const n = await trafficManager.loadRealModels?.();
      const tCount = (trafficManager.loadedCount || n || 0);
      try {
        trafficManager.ready = true;
        if ((trafficManager.loadedCount || 0) > 0 && (trafficManager.vehicles?.length || 0) < 5) {
          for (let i = 0; i < 6; i++) trafficManager._spawn?.(true);
        }
      } catch (e) {}
      const k = trafficManager.templates?.keke?.length || 0;
      const o = trafficManager.templates?.okada?.length || 0;
      const cars = trafficManager.templates?.car?.length || 0;
      const ms = trafficManager.lastLoadMs || 0;
      if (tCount) loaded.push('traffic ' + tCount + ' (k' + k + '/o' + o + '/c' + cars + ') ' + ms + 'ms');
      else loaded.push('traffic 0 GLB · ' + ms + 'ms');
      try {
        const slow = (trafficManager.loadLog || []).filter((x) => x.ok && x.ms > 4000);
        if (slow.length) showBanner('Slow GLB: ' + slow.map((x) => x.path.split('/').pop() + ' ' + x.ms + 'ms').slice(0, 2).join(', '));
      } catch (e) {}
      try {
        passengerManager.assets = assetManager;
        const _paxT0 = performance.now();
        await passengerManager.initModels?.();
        const _paxMs = Math.round(performance.now() - _paxT0);
        if (passengerManager.pedModel) loaded.push('pax ' + _paxMs + 'ms');
        else loaded.push('pax fail ' + _paxMs + 'ms');
      } catch (e) {}
      try {
        pedestrianManager.assets = assetManager;
        pedestrianManager.scene = scene;
        pedestrianManager.keke = kekeController;
        const _pedT0 = performance.now();
        await pedestrianManager.init?.();
        const _pedMs = Math.round(performance.now() - _pedT0);
        if (pedestrianManager.template) loaded.push('peds ' + _pedMs + 'ms');
        else loaded.push('peds fail ' + _pedMs + 'ms');
      } catch (e) {}
      try {
        await landmarkManager.init?.();
        if (landmarkManager.ready) loaded.push('landmarks×' + (landmarkManager.landmarks?.length || 0));
      } catch (e) {}
      try {
        await window.__kanoKenney?.init?.();
        if (window.__kanoKenney?.ready) loaded.push('props');
      } catch (e) {}
      try {
        await window.__kanoFlyovers?.init?.();
        if (window.__kanoFlyovers?.ready) loaded.push('flyovers');
      } catch (e) {}
      window.__kanoModelsLoading = false;
      window.__kanoModelsDone = (trafficManager.loadedCount || 0) > 0 || loaded.includes('keke') || loaded.some((x) => String(x).startsWith('keke'));
      try {
        const chip = document.getElementById('kano-load-chip');
        if (chip) {
          const gfx = window.__kanoGraphics || localStorage.getItem('kano_graphics_v1') || 'balanced';
          chip.textContent = loaded.length ? ('Ready · ' + loaded.join(', ') + ' · gfx ' + gfx) : ('Procedural · gfx ' + gfx);

          setTimeout(() => { try { chip.style.display = 'none'; } catch (e) {} }, 2800);
        }
      } catch (e) {}
      if (loaded.length) showBanner('✅ Assets: ' + loaded.join(', '));
      else showBanner('⚠️ No GLBs loaded — check public/assets/models on Vercel');
      try {
        const lines = loaded.length ? loaded.slice() : ['NO GLBs — open /assets/models/keke.glb on your live URL'];
        if (!(trafficManager.loadedCount > 0)) lines.push('TRAFFIC 0 — host missing vehicle GLBs');
        window.__kanoShowModelPanel?.(lines);
      } catch (e) {}
      try {
        window.__kanoRC = {
          version: '1.0.0-rc1',
          loaded: loaded.slice(),
          traffic: trafficManager.loadedCount || 0,
          time: Date.now()
        };
        console.log('[RC1]', window.__kanoRC);
      } catch (e) {}
    } catch (e) {
      console.error('applyModels', e);
      showBanner('Model load error — see console');
      window.__kanoModelsLoading = false;
      window.__kanoModelsDone = (trafficManager.loadedCount || 0) > 0 || loaded.includes('keke') || loaded.some((x) => String(x).startsWith('keke'));
      try {
        const chip = document.getElementById('kano-load-chip');
        if (chip) chip.style.display = 'none';
      } catch (err) {}
    }
  };


  // ===== CRITICAL: start works NOW even if rest of bootstrap fails =====
  let gameSystemsReady = true;
  window.__kanoStartShift = function earlyStartShift() {
    try {
      hideLoading();
      gameStarted = true;
      window.__kanoDistBonus = 0;
      window.__kanoAllMissionsDone = false;
      window.__kanoDrops = 0;
      try {
        if (typeof missionManager !== 'undefined' && missionManager) {
          missionManager.lives = Math.max(3, missionManager.lives || 3);
        }
        if (typeof collisionSystem !== 'undefined' && collisionSystem?.repair) collisionSystem.repair();
      } catch (e) {}
      try {
        kekeGroup.position.set(3.8, 0, 0);
        kekeGroup.rotation.set(0, 0, 0);
        kekeController.velocity = 0;
        kekeController.maxSpeed = 36;
      } catch (e) {}
      const menu = document.getElementById('main-menu-overlay');
      if (menu) menu.style.display = 'none';
      const mc = document.getElementById('mobile-controls-overlay');
      if (mc) mc.style.display = 'block';
      try {
        flow.state = 'DRIVING';
        flow.engineStarted = true;
        cameraRig.setMode?.('chase');
        cameraRig._snapToTarget?.();
      } catch (e) {
        camera.position.set(3.8, 4.2, -11.5);
        camera.lookAt(3.8, 1, 10);
      }
      try { if (typeof dashHud !== 'undefined') dashHud.show?.(); } catch (e) {}
      try { if (typeof radar !== 'undefined') radar.show?.(); } catch (e) {}
      try {
        // Ensure some traffic on the road
        if (trafficManager.vehicles && trafficManager.vehicles.length < 3) {
          for (let i = 0; i < 3; i++) trafficManager._spawn?.(false);
        }
      } catch (e) {}
      if (!document.getElementById('kano-speed-big')) {
        const sp = document.createElement('div');
        sp.id = 'kano-speed-big';
        sp.style.cssText = 'position:fixed;bottom:130px;left:50%;transform:translateX(-50%);z-index:55;pointer-events:none;font:900 32px/1 system-ui;color:#ffcc00;text-shadow:0 2px 10px #000,0 0 2px #000;text-align:center;';
        sp.innerHTML = '0 km/h<div id="kano-mission-line" style="font:700 11px system-ui;color:#80cbc4;margin-top:4px;"></div>';
        document.body.appendChild(sp);
      }
      try {
        const chip = document.getElementById('cash-chip') || document.getElementById('earnings');
        if (chip) chip.textContent = (chip.id === 'cash-chip' ? 'CASH ₦' : '') + (passengerManager.dailyEarnings || 0);
      } catch (e) {}
      
      try { window.__kanoApplyModels?.(); } catch (e) {}
      if (!document.getElementById('kano-hearts')) {
        const hearts = document.createElement('div');
        hearts.id = 'kano-hearts';
        hearts.style.cssText = 'position:fixed;top:12px;right:12px;z-index:55;pointer-events:none;font:900 16px system-ui;color:#ff5252;text-shadow:0 1px 4px #000;';
        hearts.textContent = '♥♥♥';
        document.body.appendChild(hearts);
      }
      if (!document.getElementById('kano-life-strip')) {
        const strip = document.createElement('div');
        strip.id = 'kano-life-strip';
        strip.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:54;pointer-events:none;font:700 11px/1.3 system-ui;color:#eee;background:rgba(0,0,0,0.55);padding:6px 12px;border-radius:10px;white-space:nowrap;max-width:95vw;overflow:hidden;';
        strip.textContent = 'PAX 0/3 · COND 100% · HEAT 0%';
        document.body.appendChild(strip);
      }
      try {
        const h = Math.floor((window.timeInMinutes || 360) / 60) % 24;
        if (h < 10) showBanner('Morning shift — market routes busy');
        else if (h < 16) showBanner('Afternoon shift — watch KAROTA');
        else showBanner('Evening shift — night fares soon');
      } catch (e) {}
      try {
        trafficManager.ready = true;
        if ((trafficManager.vehicles?.length || 0) < 4) {
          for (let i = 0; i < 5; i++) trafficManager._spawn?.(true);
        }
        roadsideLife?.init?.();
        for (let i = 0; i < 4; i++) pedestrianManager?._spawn?.(true);
        for (let i = 0; i < 4; i++) passengerManager?._spawnWaiter?.(0);
        window.__kanoWorldSeed = true;
      } catch (e) {}
      showBanner('🚗 Drive! Hold ACCEL · SLOW at green pads');
      try {
        if (window.__kanoRoadMode !== 'single') {
          setTimeout(() => showBanner('Keep RIGHT carriageway · oncoming is LEFT'), 1800);
        }
      } catch (e) {}

      setTimeout(() => {
        try {
          const mode = window.__kanoGameMode || 'career';
          showBanner('Shift brief · mode ' + mode + ' · RIGHT lane · green board · gold drop');
        } catch (e) {}
      }, 2500);

      try {
        let vb = document.getElementById('kano-ver-badge');
        if (!vb) {
          vb = document.createElement('div');
          vb.id = 'kano-ver-badge';
          vb.style.cssText = 'position:fixed;top:8px;right:8px;z-index:95;font:700 10px system-ui;color:#90a4ae;background:rgba(0,0,0,0.5);padding:3px 8px;border-radius:6px;pointer-events:none;';
          document.body.appendChild(vb);
        }
        vb.textContent = 'KANO KEKE · 1.0.0-rc1';
      } catch (e) {}

      setTimeout(() => {
        try {
          showBanner('Dual road: stay RIGHT · oncoming is LEFT · Graphics menu if blurry');
        } catch (e) {}
      }, 3500);

      window.__kanoStartQueued = false;
      try {
        const b = document.getElementById('start-game-btn');
        if (b) { b.disabled = false; b.style.opacity = '1'; b.textContent = 'Start Shift'; }
      } catch (e) {}
    } catch (err) {
      console.error('earlyStart', err);
      showBanner('Start failed — try again');
    }
  };
  if (window.__kanoStartQueued) {
    window.__kanoStartQueued = false;
    try { window.__kanoStartShift(); } catch (e) {}
  }
  // ===== end early start =====
  // Minimal loop so drive works even if rest of bootstrap crashes
  const clock = new THREE.Clock();
  window.__kanoFullFrame = null;
  window.__kanoLastFrameTs = 0;
  function minimalAnimate() {
    requestAnimationFrame(minimalAnimate);
    if (typeof window.__kanoFullFrame === 'function') {
      try {
        const now = performance.now();
        if (now - (window.__kanoLastFrameTs || 0) < 8) return; // prevent double RAF (boot+minimal)
        window.__kanoLastFrameTs = now;
        window.__kanoFullFrame();
      } catch (e) { console.warn(e); }
      return;
    }
    const delta = Math.min(clock.getDelta(), 0.05);
    if (!gameStarted) {
      window.__menuFrame = (window.__menuFrame || 0) + 1;
      if (window.__menuFrame % 3 === 0) {
        try {
          camera.position.set(8, 5, 12);
          camera.lookAt(0, 1, 0);
          renderer.render(scene, camera);
        } catch (e) {}
      }
      return;
    }
    try {
      let throttle = Number(input.throttle) || 0;
      let steer = Number(input.steering) || 0;
      if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
      if (keys['KeyS'] || keys['ArrowDown']) throttle = -1;
      if (keys['KeyA'] || keys['ArrowLeft']) steer = -1;
      if (keys['KeyD'] || keys['ArrowRight']) steer = 1;
      // Wet road grip when raining
      try {
        const w = weatherManager?.currentWeather || '';
        if (String(w).toUpperCase().includes('RAIN') || String(w).toUpperCase().includes('STORM')) {
          steer *= 0.82;
          if (throttle > 0) throttle *= 0.9;
        }
      } catch (e) {}
      // Load penalty when seats full (kano-run parity)
      try {
        const load = (passengerManager.onBoard?.length || 0) / Math.max(1, passengerManager.capacity || 3);
        if (load > 0.5 && throttle > 0) throttle *= 1 - load * 0.18;
      } catch (e) {}
      // auto pull-over removed (was causing right drift)
      if (Math.abs(steer) < 0.08) steer = 0;
      kekeController.setInput(throttle, steer);
      kekeController.update(delta);
      // Idle curb wait (kano-run)
      try {
        if ((kekeController.currentSpeed || 0) < 0.4) {
          window.__kanoIdleT = (window.__kanoIdleT || 0) + delta;
          if (window.__kanoIdleT > 6 && window.__kanoIdleT < 6.2) {
            showBanner('Waiting for passengers…');
          }
        } else {
          window.__kanoIdleT = 0;
        }
      } catch (e) {}
      // Wrong-way soft warning (dual carriageway: stay on right-ish +x)
      try {
        if (window.__kanoRoadMode !== 'single' && kekeGroup.position.x < -1.5 && kekeController.currentSpeed > 6) {
          window.__wrongWayT = (window.__wrongWayT || 0) + delta;
          if (window.__wrongWayT > 4) {
            window.__wrongWayT = 0;
            showBanner('⚠️ Keep right on dual carriageway');
          }
        } else {
          window.__wrongWayT = 0;
        }
      } catch (e) {}
      // Reverse cue
      if (throttle < -0.5 && (kekeController.velocity || 0) < -0.5) {
        if (!window.__revBanner || performance.now() - window.__revBanner > 2500) {
          window.__revBanner = performance.now();
          showBanner('⏪ Reverse');
        }
      }

      cameraRig.update(delta, kekeController.currentSpeed);
      try { roadSystem.update?.(kekeGroup.position.z); } catch (e) {}
      try { landmarkManager.update?.(kekeGroup.position.z, showBanner); } catch (e) {}
      try { trafficManager.update?.(delta, !!(isHornActive || input.horn)); } catch (e) {}
      try { passengerManager.update?.(delta, showBanner); } catch (e) {}
      try {
        if (gameStarted && (window.__kanoPaxHunt || 0) < 2) {
          window.__kanoPaxHuntT = (window.__kanoPaxHuntT || 0) + delta;
          if (window.__kanoPaxHuntT > 8 && !(passengerManager.waiting?.length)) {
            window.__kanoPaxHunt = (window.__kanoPaxHunt || 0) + 1;
            window.__kanoPaxHuntT = 0;
            for (let i = 0; i < 3; i++) passengerManager._spawnWaiter?.(kekeGroup.position.z + 15 + i * 18);
            showBanner('Passengers ahead — look for green pads');
          }
        }
      } catch (e) {}
      try {
        if ((kekeController.currentSpeed || 0) > 8 && passengerManager.waiting?.length) {
          const pz = kekeGroup.position.z, px = kekeGroup.position.x;
          for (const p of passengerManager.waiting) {
            if (!p.mesh) continue;
            const d = Math.hypot(p.mesh.position.x - px, p.mesh.position.z - pz);
            if (d < 12 && !(window.__kanoBoardTip > performance.now())) {
              window.__kanoBoardTip = performance.now() + 8000;
              showBanner('SLOW — green pad to pick up');
              break;
            }
          }
        }
      } catch (e) {}
      const kmh2 = Math.round((kekeController.currentSpeed || 0) * 3.6);
      try {
        const distKm = Math.abs(kekeGroup.position.z || 0) / 1000;
        const mile = Math.floor(distKm);
        if (mile > 0 && mile !== window.__kanoKmMile) {
          window.__kanoKmMile = mile;
          showBanner(mile + ' km driven this shift');
        }
      } catch (e) {}

      try {
        const sb = document.getElementById('kano-speed-big');
        if (sb) {
          sb.style.transform = kmh2 > 40 ? 'scale(1.06)' : 'scale(1)';
          sb.style.transition = 'transform 0.15s';
        }
      } catch (e) {}

      const big2 = document.getElementById('kano-speed-big');
      if (big2) big2.textContent = kmh2 + ' km/h';
      renderer.render(scene, camera);
    } catch (e) {
      console.warn('minFrame', e);
    }
  }

  window.__kanoRepairEngine = () => {
    try {
      collisionSystem?.repair?.();
      if (missionManager && missionManager.lives < 3) {
        missionManager.lives = Math.min(3, (missionManager.lives || 0) + 1);
      }
      showBanner('🔧 Mechanic at PMS — engine topped up');
    } catch (e) {}
  };
  window.__kanoCycleCam = () => {
    try {
      const mode = cameraRig.cycleMode?.() || 'chase';
      showBanner('📷 ' + String(mode).toUpperCase());
    } catch (e) {}
  };
  window.__kanoEndShift = () => {
    try {
      if (!window.__endConfirm) {
        window.__endConfirm = true;
        showBanner('Press END again to finish shift');
        setTimeout(() => { window.__endConfirm = false; }, 3000);
        return;
      }
      window.__endConfirm = false;
      const cash = passengerManager?.dailyEarnings ?? 0;
      let result = { score: cash, level: 1 };
      try {
        result = missionManager.settleShift(cash, fuelManager?.fuel ?? 50);
        if (result?.leveled) {
          setTimeout(() => showBanner('⬆️ LEVEL UP · Lv' + result.level + '!'), 1400);
          try {
            const unlocked = charSelect.syncUnlocksByLevel?.(result.level) || [];
            if (unlocked.length) {
              setTimeout(() => showBanner('🔓 Unlocked: ' + unlocked.join(', ')), 2600);
              charSelect.populateUI?.();
            }
          } catch (e) {}
        } else if (result?.xpGain) {
          setTimeout(() => showBanner('✨ +' + result.xpGain + ' XP'), 1400);
        }
        try {
          const rank = missionManager.rankForScore?.(result?.score || cash) || '';
          if (rank) setTimeout(() => showBanner('🏅 ' + rank), 2800);
        } catch (e) {}
      } catch (e) {}
      // Star rating life-sim
      try {
        let stars = 1;
        if (cash >= 1500) stars++;
        if (cash >= 3000) stars++;
        if ((passengerManager.combo || 0) >= 3) stars++;
        if ((fuelManager?.fuel ?? 0) > 20) stars++;
        if ((missionManager?.lives ?? 0) >= 2) stars++;
        stars = Math.min(5, stars);
        const starStr = '★'.repeat(stars) + '☆'.repeat(5 - stars);
        setTimeout(() => showBanner('Shift rating ' + starStr), 900);
      } catch (e) {}
      try {
        HighScoreBoard.submit({
          score: result.score || cash,
          cash,
          driver: charSelect.getDriver()?.name || 'RuffNeck',
          route: document.getElementById('route-name-display')?.textContent || 'Kano'
        });
        HighScoreBoard.renderOnMenu();
      } catch (e) {}
      try {
        SaveSystem.saveGame({
          cash,
          currentLevel: result.level || missionManager?.level || 1,
          highScore: result.score || 0
        });
      } catch (e) {}
      gameStarted = false;
      paused = false;
      const menu = document.getElementById('main-menu-overlay');
      if (menu) menu.style.display = 'flex';
      const mc = document.getElementById('mobile-controls-overlay');
      if (mc) mc.style.display = 'none';
      try { dashHud?.hide?.(); } catch (e) {}
      const big = document.getElementById('kano-speed-big');
      if (big) big.remove();
      const rh = document.getElementById('kano-race-hud');
      if (rh) rh.remove();
            const fuelLeft = Math.round(fuelManager?.fuel ?? 0);
      // Play streak (calendar days WAT)
      try {
        const dayKey = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
        const prev = localStorage.getItem('kano_last_play_day');
        let streak = parseInt(localStorage.getItem('kano_play_streak') || '0', 10);
        if (prev !== dayKey) {
          const prevT = prev ? Date.parse(prev + 'T12:00:00Z') : 0;
          const curT = Date.parse(dayKey + 'T12:00:00Z');
          if (prevT && curT - prevT <= 90000000) streak += 1;
          else streak = 1;
          localStorage.setItem('kano_last_play_day', dayKey);
          localStorage.setItem('kano_play_streak', String(streak));
        }
        window.__kanoStreak = streak;
        if (streak >= 2) {
          const bonus = Math.min(500, streak * 50);
          passengerManager.dailyEarnings += bonus;
          showBanner('🔥 ' + streak + '-day streak · +₦' + bonus);
        }
      } catch (e) {}
      try {
        const dayKey = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
        const bestKey = 'kano_best_' + dayKey;
        const prevBest = parseInt(localStorage.getItem(bestKey) || '0', 10);
        if (cash > prevBest) {
          localStorage.setItem(bestKey, String(cash));
          setTimeout(() => showBanner('🥇 New best today · ₦' + cash), 2000);
        }
      } catch (e) {}
      // Bank run earnings into wallet (kano-run style)
      try {
        window.__kanoBanked = (window.__kanoBanked || 0) + Math.max(0, cash - 500);
        SaveSystem.saveGame({
          cash: 1500,
          banked: window.__kanoBanked,
          savings: window.__kanoSavings || 0,
          currentLevel: result.level || 1
        });
        setTimeout(() => showBanner('🏦 Banked wallet ₦' + window.__kanoBanked), 3200);
      } catch (e) {}
      const dropCount = window.__kanoDrops || 0;
      const km = (Math.abs(kekeGroup.position.z || 0) / 1000).toFixed(2);
      if (window.__kanoFuelChallenge && fuelLeft >= 10 && parseFloat(km) >= 0.4) {
        const bonus = 1200;
        passengerManager.dailyEarnings += bonus;
        cash = passengerManager.dailyEarnings;
        showBanner('Fuel Challenge clear · +₦' + bonus);
      }
      const mins = Math.max(1, Math.round((shiftElapsed || 0) / 60));
      const epm = Math.round(cash / mins);
      showBanner('✅ Run · ₦' + cash + ' · ' + dropCount + ' drops · ' + km + 'km · ' + mins + 'm · ₦' + epm + '/min');
      setTimeout(() => showBanner('High scores updated · Start again when ready'), 1600);
      try {
        window.__kanoLastRunText =
          'KANO KEKE · ₦' + cash + ' · ' + (window.__kanoDrops || 0) + ' drops · ' +
          (typeof km !== 'undefined' ? km : '?') + 'km · play free';
        if (!document.getElementById('kano-share-btn')) {
          const sb = document.createElement('button');
          sb.id = 'kano-share-btn';
          sb.textContent = 'Share run';
          sb.style.cssText = 'position:fixed;bottom:70px;left:50%;transform:translateX(-50%);z-index:95;padding:10px 18px;border-radius:20px;border:2px solid #ffcc00;background:rgba(0,0,0,0.85);color:#ffcc00;font-weight:900;cursor:pointer;';
          sb.onclick = async () => {
            const text = window.__kanoLastRunText || 'KANO KEKE';
            try {
              if (navigator.share) await navigator.share({ title: 'KANO KEKE', text });
              else {
                await navigator.clipboard.writeText(text);
                showBanner('Copied run to clipboard');
              }
            } catch (e) {
              try {
                await navigator.clipboard.writeText(text);
                showBanner('Copied run to clipboard');
              } catch (e2) {
                showBanner(text);
              }
            }
          };
          document.body.appendChild(sb);
          setTimeout(() => { try { sb.remove(); } catch (e) {} }, 20000);
        }
      } catch (e) {}
      try {
        const b = document.getElementById('start-game-btn');
        if (b) { b.textContent = 'Start Next Shift'; b.disabled = false; b.style.opacity = '1'; }
      } catch (e) {}
    } catch (e) {
      console.warn('endShift', e);
      showBanner('Shift ended');
      gameStarted = false;
      const menu = document.getElementById('main-menu-overlay');
      if (menu) menu.style.display = 'flex';
    }
  };

  minimalAnimate();
  // EARLY mobile controls
  try {
    setupMobileControls(input, () => { try { window.__kanoHorn?.(); } catch (e) {} }, () => {});
  } catch (e) { console.warn('mobile', e); }

  passengerManager.negotiationBonus = driver.negotiationBonus || 1;
  passengerManager.tipBonus = driver.tipBonus || 1;
  const seatOccupancy = new KekeSeatOccupancy(kekeGroup, assetManager);
  try { const p = seatOccupancy.init?.(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  const dashHud = new DashHUD();
  const radar = new ProximityRadar();
  const fatigue = new DriverFatigueSystem(charSelect.getDriver());
  const achievements = new AchievementSystem();
  const tutorial = new FirstShiftTutorial();
  let shiftElapsed = 0;
  let shiftStartCash = 0;
  const roadsideLife = new KanoRoadsideLife(scene);
  try { roadsideLife.init(); } catch (e) { console.warn('roadside', e); }
  const kenneyProps = new KenneyRoadProps(scene, assetManager);
  const flyoverSystem = new KanoFlyoverSystem(scene, assetManager);
  window.__kanoFlyovers = flyoverSystem;

  window.__kanoKenney = kenneyProps;

  const missionManager = new MissionManager();

  function _updateMissionHud(mm) {
    try {
      const goals = mm?.shiftGoals || [];
      // Hide legacy duplicate mission nodes
      ['mission-hud', 'kano-mission-dup', 'shift-goals-old'].forEach((id) => {
        const n = document.getElementById(id);
        if (n) n.style.display = 'none';
      });
      let el = document.getElementById('mission-hud-live');
      if (!el) {
        el = document.createElement('div');
        el.id = 'mission-hud-live';
        el.style.cssText =
          'position:fixed;top:72px;left:8px;z-index:56;pointer-events:none;' +
          'font:700 11px/1.4 system-ui;color:#fff;background:rgba(0,0,0,0.62);' +
          'padding:6px 10px;border-radius:8px;max-width:42vw;' +
          'text-shadow:0 1px 2px #000;border:1px solid rgba(255,255,255,0.12);';
        document.body.appendChild(el);
      }
      if (!goals.length) {
        el.innerHTML = '<span style="color:#90a4ae">Shift open</span>';
        return;
      }
      el.innerHTML = goals
        .slice(0, 3)
        .map((g) => {
          const label = g.label || g.text || 'Mission';
          const done = g.done;
          const col = done ? '#69f0ae' : '#ffe082';
          return (
            '<div style="color:' +
            col +
            '">' +
            (done ? '✓ ' : '○ ') +
            label +
            '</div>'
          );
        })
        .join('');
      const ml = document.getElementById('kano-mission-line');
      if (ml) {
        const next = goals.find((g) => !g.done);
        ml.textContent = next ? next.label || next.text || '' : 'Missions clear';
      }
    } catch (e) {
      console.warn('missionHud', e);
    }
  }


  missionManager.loadProgress(saved);
  const missionBoard = new MissionBoardUI(missionManager, charSelect);
  try { missionBoard.showPreview(); } catch (e) {}
  try { HighScoreBoard.renderOnMenu(); } catch (e) {}
  try {
    if (!document.getElementById('how-to-btn')) {
      const b = document.createElement('button');
      b.id = 'how-to-btn';
      b.textContent = 'How to Play';
      b.style.cssText = 'margin:8px 16px;padding:10px 14px;border-radius:10px;border:1px solid #80cbc4;background:rgba(0,0,0,0.5);color:#80cbc4;font-weight:800;cursor:pointer;';
      b.onclick = () => window.__kanoShowTips?.();
      document.getElementById('main-menu-overlay')?.querySelector('.menu-buttons')?.appendChild(b);
    }
  } catch (e) {}
  try {
    const dayKey = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
    const best = parseInt(localStorage.getItem('kano_best_' + dayKey) || '0', 10);
    if (best > 0) {
      let el = document.getElementById('kano-best-today');
      if (!el) {
        el = document.createElement('div');
        el.id = 'kano-best-today';
        el.style.cssText = 'color:#ffcc00;font-weight:800;font-size:13px;margin:6px 16px;';
        document.getElementById('main-menu-overlay')?.querySelector('.menu-buttons')?.prepend(el);
      }
      el.textContent = '🥇 Best today · ₦' + best;
      try {
        const hs = HighScoreBoard.load?.() || [];
        if (hs[0]) {
          let sc = document.getElementById('kano-best-score');
          if (!sc) {
            sc = document.createElement('div');
            sc.id = 'kano-best-score';
            sc.style.cssText = 'color:#90caf9;font-weight:700;font-size:12px;margin:4px 16px;';
            el.after(sc);
          }
          sc.textContent = '⭐ Best score · ' + (hs[0].score || 0) + ' pts · ' + (hs[0].driver || '');
          try {
            const rank = missionManager?.rankForScore?.(hs[0].score || 0) || '';
            if (rank) {
              let nr = document.getElementById('kano-naija-rank');
              if (!nr) {
                nr = document.createElement('div');
                nr.id = 'kano-naija-rank';
                nr.style.cssText = 'color:#ce93d8;font-weight:800;font-size:12px;margin:4px 16px;';
                sc.after(nr);
              }
              nr.textContent = '🏅 Naija Rank · ' + rank;
            }
          } catch (e) {}
        }
      } catch (e) {}
    }
  } catch (e) {}

  const collisionSystem = new KekeCollisionSystem(kekeGroup, kekeController, trafficManager, missionManager);
  const nearMiss = new NearMissSystem(kekeGroup, kekeController, trafficManager, missionManager);


  const fuelManager = new FuelManager(kekeController);
  const maintenance = new KekeMaintenanceEngine(kekeController, fuelManager);

  const streetEvents = new StreetEventSystem(kekeController, passengerManager, fuelManager);
  const fuelStations = new FuelStationSystem(scene, fuelManager, passengerManager);
  const batterySystem = new ElectricBatterySystem(kekeController, passengerManager);
  try { batterySystem.load(saved); } catch (e) {}
  window.__kanoBattery = batterySystem;

  try { fuelStations.init(); } catch (e) { console.warn('fuel stations', e); }
  const policeEngine = new PoliceCheckpointEngine(scene, kekeController, passengerManager);
  policeEngine.spawnCheckpoint(200);
  const audioEngine = new KanoAudioEngine();
  const economy = new EconomyLoop(typeof saveSystem !== 'undefined' ? saveSystem : null);
  window.__kanoEconomy = economy;
  const progression = new ProgressionSystem();
  window.__kanoProgress = progression;
  const cosmetics = new CosmeticInventory();
  window.__kanoCosmetics = cosmetics;
  try { setupAccessibility(); } catch (e) { console.warn('a11y', e); }

  window.__kanoCatalog = COSMETIC_CATALOG;
  window.__kanoPricingNotes = PRICING_NOTES;



  const streetAmbience = new StreetAmbience(audioEngine);
  window.__kanoAmbience = streetAmbience;
  try {
    document.addEventListener('pointerdown', () => streetAmbience.start(), { once: true });
  } catch (e) {}

  const voiceBank = new HausaVoiceBank(audioEngine);
  audioEngine.setup(camera, kekeGroup);
  audioEngine.enableOnInteraction();
  window.__kanoHorn = () => { try { audioEngine.playHorn(); } catch (e) {} };


  pedestrianManager = pedestrianManager || new PedestrianManager(scene, kekeController, assetManager);
  window.__kanoPeds = pedestrianManager;
  // peds deferred until after Start Shift
  // Light exhaust + dust (mobile-safe counts)
  let particleSystem = { update() {} };
  if (!isMobile) {
    try {
      particleSystem = new KanoParticleSystem(scene, kekeGroup);
    } catch (e) {
      console.warn('particles', e);
    }
  }
  let weatherManager = { update() {}, currentWeather: 'CLEAR', forceWeather() {} };
  try { weatherManager = new KanoWeatherManager(scene, kekeController, passengerManager); } catch (e) { console.warn('weather', e); }
  const customizer = new KekeCustomizer(scene, kekeGroup);
  const prayerManager = new PrayerTimeManager({ stamina: 100, stressLevel: 0 });
  const settlementManager = new DailySettlementManager(passengerManager, fuelManager, kekeController, missionManager);
  settlementManager.loadDaily(saved);
  window.__kanoSettle = (result) => settlementManager.settle(result);
  const pauseMenu = new PauseMenu({
    onResume: () => { paused = false; if (flow.state === 'PAUSED') flow.setState('DRIVING'); },
    onEndShift: () => {
      paused = false;
      const result = missionManager.settleShift(passengerManager.dailyEarnings, fuelManager.fuel ?? 50);
      try {
        const unlocked = charSelect.syncUnlocksByLevel?.(result.level) || [];
        if (unlocked.length) showBanner('🔓 Unlocked: ' + unlocked.join(', '));
        charSelect.populateUI();
      } catch (e) {}
      try { achievements.onShiftEnd(result.score, false); } catch (e) {}
      try {
        HighScoreBoard.submit({
          score: result.score,
          cash: passengerManager.dailyEarnings,
          driver: charSelect.getDriver()?.name || 'RuffNeck',
          route: document.getElementById('route-name-display')?.textContent || 'Kano'
        });
      } catch (e) {}
      settlementManager.settle(result);
    },
    onCamera: () => {
      const mode = cameraRig.cycleMode?.() || 'chase';
      showBanner(`📷 Camera: ${mode.toUpperCase()}`);
    },
    onQuality: () => {
      window.__kanoLowQuality = !window.__kanoLowQuality;
      if (window.__kanoLowQuality) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
        camera.far = 160;
        trafficManager.maxVehicles = 4;
        showBanner('Quality: LOW (faster)');
      } else {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
        camera.far = 500;
        trafficManager.maxVehicles = 6;
        showBanner('Quality: HIGH');
      }
      camera.updateProjectionMatrix();
    },
    onGarage: () => {
      customizer.openShop(passengerManager.dailyEarnings, (cost) => {
        if (passengerManager.dailyEarnings >= cost) {
          passengerManager.dailyEarnings -= cost;
          const earn = document.getElementById('earnings');
          if (earn) earn.innerText = passengerManager.dailyEarnings;
          showBanner(`Purchased (−₦${cost})`);
          return true;
        }
        showBanner('Not enough cash');
        return false;
      });
    }
  });


  function _showContinueModal(missionManager, collisionSystem, kekeController) {
    if (document.getElementById('continue-modal')) return;
    const m = document.createElement('div');
    m.id = 'continue-modal';
    m.style.cssText =
      'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:160;display:flex;align-items:center;justify-content:center;padding:12px;';
    const lives = missionManager?.lives ?? 0;
    const continues = missionManager?.continues ?? 0;
    m.innerHTML = `
      <div style="background:#1a1a24;border:2px solid #ff5252;border-radius:16px;padding:22px;max-width:320px;width:100%;color:#fff;font-family:system-ui;text-align:center;">
        <div style="font-size:28px;">💥</div>
        <h2 style="color:#ff5252;margin:8px 0;">KEKE WRECKED</h2>
        <p style="color:#b0bec5;font-size:14px;line-height:1.5;">Engine down. Lives left: <b>${lives}</b><br/>Continues: <b>${continues}</b></p>
        <button id="btn-continue-pay" style="width:100%;margin:8px 0;padding:14px;border:none;border-radius:10px;font-weight:900;background:#ffcc00;color:#000;cursor:pointer;">USE LIFE SAVER — ₦1,500</button>
        <button id="btn-continue-end" style="width:100%;margin:4px 0;padding:12px;border:1px solid #666;border-radius:10px;font-weight:700;background:#333;color:#fff;cursor:pointer;">END SHIFT</button>
      </div>`;
    document.body.appendChild(m);
    m.querySelector('#btn-continue-pay')?.addEventListener('click', () => {
      if (window.__kanoBuyContinue?.()) {
        showBanner('🛠 Repaired — drive on!');
        paused = false;
        if (flow.state === 'PAUSED') flow.setState('DRIVING');
      }
    });
    m.querySelector('#btn-continue-end')?.addEventListener('click', () => {
      m.remove();
      try { window.__kanoEndShift?.(); } catch (e) {}
      // Fallback: reload menu
      try {
        paused = true;
        showBanner('Shift ended');
        location.reload();
      } catch (e) {}
    });
  }

  window.__kanoBuyContinue = () => {
    const r = missionManager.buyContinue(passengerManager.dailyEarnings, 1500);
    if (!r.ok) { showBanner('Need ₦1,500 for Life Saver'); return false; }
    passengerManager.dailyEarnings -= r.cost;
    const earn = document.getElementById('earnings');
    if (earn) earn.innerText = passengerManager.dailyEarnings;
    collisionSystem.repair();
    kekeController.velocity = 0;
    kekeController.maxSpeed = Math.max(kekeController.maxSpeed, 20);
    const modal = document.getElementById('continue-modal');
    if (modal) modal.remove();
    try { _updateMissionHud(missionManager); } catch (e) { console.warn(e); }
    return true;
  };

  setupMobileControls(
    input,
    () => audioEngine.playHorn(),
    () => {
      const name = audioEngine.toggleRadio();
      const el = document.getElementById('radio-display');
      if (el) el.innerText = name;
      showBanner('📻 ' + name);
    }
  );

  // Sync cash from save / early claim (do not double-grant)
  passengerManager.dailyEarnings = Math.max(
    passengerManager.dailyEarnings,
    saved.cash ?? 0,
    window.__kanoCash || 0
  );
  window.__kanoDailyPending = 0;

  window.__kanoClaimDaily = () => {
    const btn = document.getElementById('daily-claim-btn');
    try {
      // If already claimed today, say so — but allow force once per session if save is stuck
      const r = settlementManager.claimDaily();
      if (r && r.ok) {
        showBanner('🎁 Daily reward +₦' + r.amount + '!');
        window.__kanoCash = passengerManager.dailyEarnings;
        const earn = document.getElementById('earnings');
        if (earn) earn.innerText = passengerManager.dailyEarnings;
        if (btn) {
          btn.textContent = 'CLAIMED +₦' + r.amount;
          btn.style.background = '#2e7d32';
          btn.style.color = '#fff';
        }
        let chip = document.getElementById('menu-cash-chip');
        if (!chip) {
          chip = document.createElement('div');
          chip.id = 'menu-cash-chip';
          chip.style.cssText = 'color:#4caf50;font-weight:900;font-size:16px;margin:8px;text-align:center;';
          document.querySelector('.menu-buttons')?.prepend(chip);
        }
        chip.textContent = 'CASH ₦' + passengerManager.dailyEarnings;
        SaveSystem.saveGame({
          cash: passengerManager.dailyEarnings,
          lastDailyClaim: settlementManager.lastDailyClaim,
          currentLevel: missionManager.level,
          highScore: missionManager.highScore
        });
      } else {
        showBanner('Daily already claimed today — come back tomorrow.');
        if (btn) btn.textContent = 'ALREADY CLAIMED';
      }
    } catch (e) {
      console.warn(e);
      passengerManager.dailyEarnings += 1200;
      showBanner('🎁 Daily reward +₦1200');
      if (btn) {
        btn.textContent = 'CLAIMED +₦1200';
        btn.style.background = '#2e7d32';
      }
    }
  };
  // Ensure HTML button is bound even if early bind missed
  (function() {
    const b = document.getElementById('daily-claim-btn');
    if (b && b.dataset.bound !== '1') {
      b.dataset.bound = '1';
      const h = (e) => { e.preventDefault(); e.stopPropagation(); window.__kanoClaimDaily(); };
      b.addEventListener('click', h);
      b.addEventListener('touchend', h, { passive: false });
    }
  })();

  const mobileEl = document.getElementById('mobile-controls-overlay');
  if (mobileEl) mobileEl.style.display = 'none';

  window.__kanoTogglePause = () => {
    try {
      if (!paused) {
        const cash = passengerManager?.dailyEarnings ?? 0;
        const fuel = Math.round(fuelManager?.fuel ?? 0);
        const seats = (passengerManager?.onBoard?.length || 0) + '/' + (passengerManager?.capacity || 3);
        const kmh = Math.round((kekeController?.currentSpeed || 0) * 3.6);
        const mins = Math.max(1, Math.round((shiftElapsed || 1) / 60));
        const epm = Math.round(cash / mins);
        showBanner('⏸ ₦' + cash + ' · ₦' + epm + '/min · Fuel ' + fuel + '% · Seats ' + seats);
      }
    } catch (e) {}

    if (pauseMenu.isOpen()) {
      pauseMenu.hide();
      paused = false;
      if (flow.state === 'PAUSED') flow.setState('DRIVING');
      const mc = document.getElementById('mobile-controls-overlay');
      if (mc) mc.style.display = 'block';
      showBanner('▶ Resumed');
      if (!localStorage.getItem('kano_q_tip')) {
        localStorage.setItem('kano_q_tip', '1');
        setTimeout(() => showBanner('Tip: Pause menu → Quality LOW if phone lags'), 1200);
      }
    } else if (gameStarted) {
      paused = true;
      if (flow.state === 'DRIVING') flow.setState('PAUSED');
      try { saveShiftProgress(); } catch (e) {}
      const mc = document.getElementById('mobile-controls-overlay');
      if (mc) mc.style.display = 'none';
      pauseMenu.show();
    }
  };

  // Input
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyH' || e.code === 'Space') {
      isHornActive = true; window.__kanoHornPulse = true;
      audioEngine.playHorn();
    }
    if (e.code === 'KeyR') {
      const stations = [
        '📻 VISION FM 92.1',
        '📻 Freedom Radio 99.5',
        '📻 Express Radio Kano',
        '📻 Cool FM',
        '📻 Wazobia',
        '📻 Off'
      ];
      window.__kanoRadioIdx = ((window.__kanoRadioIdx || 0) + 1) % stations.length;
      window.__kanoRadioName = stations[window.__kanoRadioIdx].replace('📻 ','');
      showBanner(stations[window.__kanoRadioIdx]);
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (pauseMenu.isOpen()) {
        pauseMenu.hide();
        paused = false;
        if (flow.state === 'PAUSED') flow.setState('DRIVING');
        const mc = document.getElementById('mobile-controls-overlay');
        if (mc) mc.style.display = 'block';
        showBanner('▶ Resumed');
      if (!localStorage.getItem('kano_q_tip')) {
        localStorage.setItem('kano_q_tip', '1');
        setTimeout(() => showBanner('Tip: Pause menu → Quality LOW if phone lags'), 1200);
      }
      } else if (gameStarted) {
        paused = true;
        if (flow.state === 'DRIVING') flow.setState('PAUSED');
        try { saveShiftProgress(); } catch (e) {}
        const mc = document.getElementById('mobile-controls-overlay');
        if (mc) mc.style.display = 'none';
        pauseMenu.show();
      }
    }
    if (e.code === 'KeyV') {
      const mode = cameraRig.cycleMode?.() || 'chase';
      showBanner(`📷 Camera: ${mode.toUpperCase()}`);
    }
    if (e.code === 'KeyY') {
      const order = ['CLEAR', 'HEAVY_RAIN', 'HARMATTAN_HAZE'];
      const cur = weatherManager.currentWeather || 'CLEAR';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      try { weatherManager.forceWeather?.(next); } catch (err) {}
      showBanner('🌤 Weather: ' + next.replace('_', ' '));
    }
    if (e.code === 'KeyT') {
      window.timeInMinutes = (window.timeInMinutes + 60) % 1440;
      const hours = Math.floor(window.timeInMinutes / 60);
      const mins = Math.floor(window.timeInMinutes % 60);
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const h12 = ((hours + 11) % 12) + 1;
      showBanner(`⏭ Time ${h12}:${mins.toString().padStart(2,'0')} ${ampm}`);
      const clock = document.getElementById('clock-display');
      if (clock) clock.textContent = `${h12}:${mins.toString().padStart(2,'0')} ${ampm}`;
    }
    if (e.code === 'KeyL') {
      const m = headlights.toggle();
      const label = m === null ? 'AUTO' : m ? 'ON' : 'OFF';
      showBanner(`💡 Headlights: ${label}`);
    }
    if (e.code === 'KeyE') {
      passengerManager.acceptDeal((ev) => showBanner(ev));
    }
    if (e.code === 'KeyV') {
      try { window.__kanoBattery?.convertEngine?.(showBanner); } catch (err) {}
    }
    if (e.code === 'KeyY') {
      try { window.__kanoBattery?.rentBattery?.(showBanner); } catch (err) {}
    }
    if (e.code === 'KeyM') {
      try {
        maintenance?.servicingRepair?.(800, passengerManager, (m) => showBanner(typeof m === 'string' ? m : m?.msg || m));
      } catch (err) {}
    }
    if (e.code === 'KeyU') {
      try {
        maintenance?.waterCool?.(passengerManager, (m) => showBanner(typeof m === 'string' ? m : m));
      } catch (err) {}
    }
    if (e.code === 'KeyB') {
      try {
        if ((passengerManager.dailyEarnings || 0) >= 500) {
          passengerManager.dailyEarnings -= 500;
          window.__kanoSavings = (window.__kanoSavings || 0) + 500;
          SaveSystem.saveGame({
            cash: passengerManager.dailyEarnings,
            savings: window.__kanoSavings
          });
          showBanner('🏦 Saved ₦500 · Total savings ₦' + window.__kanoSavings);
          const earn = document.getElementById('earnings');
          if (earn) earn.innerText = passengerManager.dailyEarnings;
        } else {
          showBanner('Need ₦500 cash to bank');
        }
      } catch (err) {}
    }
    if (e.code === 'KeyN') {
      try { window.__kanoEndShift?.(); } catch (err) {}
      return;
      const result = missionManager.settleShift(passengerManager.dailyEarnings, fuelManager.fuel ?? 50);
      try {
        const unlocked = charSelect.syncUnlocksByLevel?.(result.level) || [];
        if (unlocked.length) showBanner('🔓 Unlocked: ' + unlocked.join(', '));
        charSelect.populateUI();
      } catch (e) {}
      try { achievements.onShiftEnd(result.score, false); } catch (e) {}
      try {
        HighScoreBoard.submit({
          score: result.score,
          cash: passengerManager.dailyEarnings,
          driver: charSelect.getDriver()?.name || 'RuffNeck',
          route: document.getElementById('route-name-display')?.textContent || 'Kano'
        });
        HighScoreBoard.renderOnMenu();
      } catch (e) {}
      settlementManager.settle(result);
      SaveSystem.saveGame({
        cash: passengerManager.dailyEarnings,
        currentLevel: result.level,
        xp: missionManager.xp,
        highScore: result.highScore,
        lastDailyClaim: settlementManager.lastDailyClaim
      });
    }
    if (e.code === 'KeyC') {
      customizer.openShop(passengerManager.dailyEarnings, (cost) => {
        if (passengerManager.dailyEarnings >= cost) {
          passengerManager.dailyEarnings -= cost;
          const earn = document.getElementById('earnings');
          if (earn) earn.innerText = passengerManager.dailyEarnings;
          showBanner(`Purchased (−₦${cost})`);
          return true;
        }
        showBanner('Not enough cash');
        return false;
      });
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'KeyH' || e.code === 'Space') isHornActive = false;
  });

  // Start shift
  window.__kanoStartShift = () => {
    // RC1 ensure models on start
    try { window.__kanoApplyModels?.(); } catch (e) {}
    // RC_START_MODEL_WATCH
    setTimeout(() => {
      try {
        if (!(window.__kanoRC?.traffic > 0)) {
          window.__kanoApplyModels?.();
          window.__kanoShowModelPanel?.([
            'Still no traffic GLBs',
            'Test: open /assets/models/keke.glb',
            'Must be 200 on Vercel public folder'
          ]);
        }
      } catch (e) {}
    }, 3500);
    if (window.__kanoStarting) return;
    if (gameStarted && (flow?.state === 'DRIVING' || flow?.engineStarted)) return;
    window.__kanoStarting = true;
    try { setTimeout(() => window.__kanoApplyModels?.(), 300); } catch (e) {}
    try {
      const g = document.getElementById('graphics-select')?.value || localStorage.getItem('kano_graphics_v1') || 'balanced';
      window.__kanoApplyGraphics?.(g);
    } catch (e) {}
    setTimeout(() => { window.__kanoStarting = false; }, 1500);
    // Re-read selection
    const ds = document.getElementById('driver-select');
    const ks = document.getElementById('keke-select');
    if (ds) charSelect.selectDriver(ds.value);
    if (ks) charSelect.selectKeke(ks.value);
    const d = charSelect.getDriver();
    const k = charSelect.getKeke();
    kekeController.maxSpeed = 32 * (k.speed || 1) * (d.speedBonus || 1);
    passengerManager.capacity = k.capacity || 3;
    passengerManager.negotiationBonus = d.negotiationBonus || 1;
    passengerManager.tipBonus = d.tipBonus || 1;

    gameStarted = true;
    // Start on right carriageway (Kano dual-road photo)
    try {
      kekeGroup.position.x = 3.8;
      kekeGroup.position.z = 0;
      kekeGroup.rotation.set(0, 0, 0);
    } catch (e) {}
    const menu = document.getElementById('main-menu-overlay');
    if (menu) menu.style.display = 'none';
    if (mobileEl) mobileEl.style.display = 'block';
    // Legacy HUD off – DashHUD is the single source of truth
    ['top-left-hud', 'top-right-hud'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    const routeSel = document.getElementById('route-select');
    const routeName = document.getElementById('route-name-display');
    if (routeSel && routeName) {
      const route = KANO_ROUTES.find((r) => String(r.id) === String(routeSel.value)) || KANO_ROUTES[0];
      if (route) routeName.textContent = route.name.split('➔')[0].trim();
    }
    // Road mode
    const roadModeSel = document.getElementById('road-mode-select');
    const roadMode = roadModeSel?.value === 'single' ? 'single' : 'dual';
    window.__kanoRoadMode = roadMode;
    try {
      roadSystem.setRoadMode?.(roadMode);
      if (roadMode === 'single') {
        kekeGroup.position.x = 0;
        kekeController.roadLimit = 5.2;
      } else {
        kekeGroup.position.x = 3.8;
        kekeController.roadLimit = 8.5;
      }
    } catch (e) { console.warn('road mode', e); }

    // Game modes
    const modeSel = document.getElementById('game-mode-select');
    window.__kanoGameMode = modeSel?.value || 'career';
    window.__kanoTimeAttack = 0;
    window.__kanoMatchDrop = false;
    window.__kanoPotholeHard = false;
    window.__kanoFuelChallenge = false;
    window.__kanoFreeRoam = false;
    window.__kanoNaijaMult = 1;
    window.__kanoNaijaActive = false;
    window.__kanoNaijaLang = null;
    try { trafficManager.raceMode = false; } catch (e) {}

    const mode = window.__kanoGameMode;
    if (mode === 'time_attack') {
      window.__kanoTimeAttack = 180;
      showBanner('Time Attack 3:00');
    } else if (mode === 'match_drop') {
      window.__kanoMatchDrop = true;
      showBanner('Match Drop — route destinations pay more');
    } else if (mode === 'potholes') {
      window.__kanoPotholeHard = true;
      showBanner('Potholes Challenge');
    } else if (mode === 'fuel_challenge') {
      window.__kanoFuelChallenge = true;
      try { fuelManager.fuel = 35; } catch (e) {}
      showBanner('Fuel Challenge — start at 35%');
    } else if (mode === 'free_roam') {
      window.__kanoFreeRoam = true;
      showBanner('Free Roam — drive Kano your way');
    } else if (mode === 'naija_hausa' || mode === 'naija_yoruba' || mode === 'naija_igbo') {
      const naijaMap = {
        naija_hausa: { label: 'Hausa', greeting: 'Sannu!', mult: 2, time: 180 },
        naija_yoruba: { label: 'Yoruba', greeting: 'E ku aaro!', mult: 2.2, time: 150 },
        naija_igbo: { label: 'Igbo', greeting: 'Ndewo!', mult: 2.5, time: 120 }
      };
      const n = naijaMap[mode];
      window.__kanoNaijaMult = n.mult;
      window.__kanoNaijaTime = n.time;
      window.__kanoNaijaActive = true;
      window.__kanoNaijaLang = n.label;
      missionManager.lives = 2;
      showBanner('🇳🇬 NAIJA · ' + n.label + ' — ' + n.greeting);
    } else if (mode === 'race') {
      try {
        trafficManager.maxVehicles = 5;
        trafficManager.startRace?.(7);
        window.__kanoRaceWon = false;
        window.__kanoRaceLead = 0;
        missionManager.lives = 2;
        window.__kanoNaijaMult = 3;
        showBanner('🏁 RACE: pass rival kekes — climb to P1');
      } catch (e) {}
    }

    const earn = document.getElementById('earnings');
    if (earn) earn.innerText = passengerManager.dailyEarnings;

    showBanner(`${d.name} · ${k.name}`);
    const goals = missionManager.startShift('Kano');
    showBanner('Mission: ' + goals.map(g => g.label).join(' · '));
    try { _updateMissionHud(missionManager); } catch (e) { console.warn(e); }
    try { missionBoard.hide(); } catch (e) {}
    dashHud.show();
    radar.show();
    // Tutorial optional
    const tutSel = document.getElementById('tutorial-select');
    if (tutSel && tutSel.value === 'on') {
      try {
        localStorage.setItem('kano_tutorial_opt_in', '1');
        localStorage.removeItem('kano_tutorial_v1');
        tutorial.start();
      } catch (e) {}
    }
    shiftElapsed = 0;
    shiftStartCash = passengerManager.dailyEarnings;
    // People stay procedural – no GLB download
    // hide old mission floating hud overlap
    const oldM = document.getElementById('mission-hud');
    if (oldM) oldM.style.display = 'none';
    // Skip fragile intro on mobile – go straight to driving
    try {
      flow.state = 'DRIVING';
      flow.engineStarted = true;
      try {
        cameraRig.setMode('chase');
        cameraRig._snapToTarget?.(); // follows keke wherever it is
      } catch (e) {
        // do not hard-reset camera to origin – snapToTarget handles it
        camera.lookAt(0, 1.2, 6.5);
      }
    } catch (e) {}
    if (!document.getElementById('kano-speed-big')) {
        const sp = document.createElement('div');
        sp.id = 'kano-speed-big';
        sp.style.cssText = 'position:fixed;bottom:130px;left:50%;transform:translateX(-50%);z-index:55;pointer-events:none;font:900 32px/1 system-ui;color:#ffcc00;text-shadow:0 2px 10px #000,0 0 2px #000;text-align:center;';
        sp.innerHTML = '0 km/h<div id="kano-mission-line" style="font:700 11px system-ui;color:#80cbc4;margin-top:4px;"></div>';
        document.body.appendChild(sp);
      }
      try {
        const chip = document.getElementById('cash-chip') || document.getElementById('earnings');
        if (chip) chip.textContent = (chip.id === 'cash-chip' ? 'CASH ₦' : '') + (passengerManager.dailyEarnings || 0);
      } catch (e) {}
      try { window.__kanoApplyModels?.(); } catch (e) {}
      if (!document.getElementById('kano-hearts')) {
        const hearts = document.createElement('div');
        hearts.id = 'kano-hearts';
        hearts.style.cssText = 'position:fixed;top:12px;right:12px;z-index:55;pointer-events:none;font:900 16px system-ui;color:#ff5252;text-shadow:0 1px 4px #000;';
        hearts.textContent = '♥♥♥';
        document.body.appendChild(hearts);
      }
      if (!document.getElementById('kano-life-strip')) {
        const strip = document.createElement('div');
        strip.id = 'kano-life-strip';
        strip.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:54;pointer-events:none;font:700 11px/1.3 system-ui;color:#eee;background:rgba(0,0,0,0.55);padding:6px 12px;border-radius:10px;white-space:nowrap;max-width:95vw;overflow:hidden;';
        strip.textContent = 'PAX 0/3 · COND 100% · HEAT 0%';
        document.body.appendChild(strip);
      }
      try {
        const h = Math.floor((window.timeInMinutes || 360) / 60) % 24;
        if (h < 10) showBanner('Morning shift — market routes busy');
        else if (h < 16) showBanner('Afternoon shift — watch KAROTA');
        else showBanner('Evening shift — night fares soon');
      } catch (e) {}
      try {
        trafficManager.ready = true;
        if ((trafficManager.vehicles?.length || 0) < 4) {
          for (let i = 0; i < 5; i++) trafficManager._spawn?.(true);
        }
        roadsideLife?.init?.();
        for (let i = 0; i < 4; i++) pedestrianManager?._spawn?.(true);
        for (let i = 0; i < 4; i++) passengerManager?._spawnWaiter?.(0);
        window.__kanoWorldSeed = true;
      } catch (e) {}
      showBanner('🚗 Drive! Hold ACCEL · SLOW at green pads');
      try {
        if (window.__kanoRoadMode !== 'single') {
          setTimeout(() => showBanner('Keep RIGHT carriageway · oncoming is LEFT'), 1800);
        }
      } catch (e) {}

      setTimeout(() => {
        try {
          const mode = window.__kanoGameMode || 'career';
          showBanner('Shift brief · mode ' + mode + ' · RIGHT lane · green board · gold drop');
        } catch (e) {}
      }, 2500);

      try {
        let vb = document.getElementById('kano-ver-badge');
        if (!vb) {
          vb = document.createElement('div');
          vb.id = 'kano-ver-badge';
          vb.style.cssText = 'position:fixed;top:8px;right:8px;z-index:95;font:700 10px system-ui;color:#90a4ae;background:rgba(0,0,0,0.5);padding:3px 8px;border-radius:6px;pointer-events:none;';
          document.body.appendChild(vb);
        }
        vb.textContent = 'KANO KEKE · 1.0.0-rc1';
      } catch (e) {}

      setTimeout(() => {
        try {
          showBanner('Dual road: stay RIGHT · oncoming is LEFT · Graphics menu if blurry');
        } catch (e) {}
      }, 3500);

    if (!localStorage.getItem('kano_drive_tips')) {
      localStorage.setItem('kano_drive_tips', '1');
      setTimeout(() => showBanner('◀ ▶ steer · ACCEL gas · BRAKE stop/reverse'), 2200);
      setTimeout(() => showBanner('Slow near people to pick up · RADIO for stations'), 5000);
    }
    try { audioEngine.playOneShot(120, 0.3, 'sawtooth', 0.08); } catch (e) {}
  };

  document.getElementById('start-game-btn')?.addEventListener('click', () => {
    if (window.__kanoStartShift) window.__kanoStartShift();
  });
  // Flush queued start from early click
  if (window.__kanoStartQueued) {
    window.__kanoStartQueued = false;
    try { window.__kanoStartShift(); } catch (e) { console.warn(e); }
  }

  // Shop
  
  // Phase next: Garajin shop open + cosmetic paints
  try {
    const shopModal = document.getElementById('shop-modal');
    const syncShopCash = () => {
      const cash = window.__kanoEconomy?.cash ?? passengerManager?.dailyEarnings ?? 1500;
      const el = document.getElementById('shop-cash');
      if (el) el.textContent = String(Math.round(cash));
      const earn = document.getElementById('earnings');
      if (earn) earn.textContent = String(Math.round(cash));
    };
    document.getElementById('open-shop-btn')?.addEventListener('click', () => {
      syncShopCash();
      if (shopModal) shopModal.style.display = 'block';
    });
    document.getElementById('close-shop')?.addEventListener('click', () => {
      if (shopModal) shopModal.style.display = 'none';
    });
    document.querySelectorAll('.shop-paint').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const cos = window.__kanoCosmetics;
        if (!cos) return showBanner('Shop not ready');
        if (cos.owns(id)) {
          cos.equip(id);
          showBanner('Equipped paint');
          return;
        }
        const r = cos.buyWithSoft(id, (h) => h?.msg && showBanner(h.msg));
        if (r?.ok) {
          cos.equip(id);
          showBanner('Bought & equipped');
          syncShopCash();
        } else {
          showBanner(r?.msg || 'Cannot buy');
        }
      });
    });
  } catch (e) { console.warn('shop', e); }

  document.getElementById('buy-neon')?.addEventListener('click', () => {
    if (passengerManager.dailyEarnings >= 3500) {
      passengerManager.dailyEarnings -= 3500;
      customizer.applyNeon?.() || customizer.installNeon?.();
      showBanner('🚨 Neon installed');
      document.getElementById('earnings').innerText = passengerManager.dailyEarnings;
    }
  });

  try { hideLoading(); } catch (e) {}
  showBanner('Select driver & route, then START SHIFT');
  showFirstRunTips();

  // Hide HUDs until start
  ['top-left-hud', 'top-right-hud'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  // ---------- Loop ----------
  let timeAccum = 0;
  let atmosAccum = 0;
  let hudAccum = 0;

  
  // Pause systems when phone locks or tab hides – prevents freeze on return
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.__kanoWasPaused = paused;
      paused = true;
      try { saveShiftProgress(); } catch (e) {}
      try { audioEngine.engineGain && (audioEngine.engineGain.gain.value = 0); } catch (e) {}
    } else {
      paused = window.__kanoWasPaused || false;
      try { clock.getDelta(); } catch (e) {} // dump long delta
    }
  });

window.__kanoFpsProbe = window.__kanoFpsProbe || createFpsProbe();
window.__kanoFullFrame = function fullFrame() {
    try { window.__kanoFpsProbe.tick(); } catch (e) {}

    const frameStart = performance.now();
    const delta = Math.min(clock.getDelta(), 0.05);
    if (!gameStarted) return;
    if (paused || (flow && flow.state === 'PAUSED')) {
      try {
        if (window.__kanoWantBloom && typeof composer !== 'undefined' && composer.render) composer.render();
        else renderer.render(scene, camera);
      } catch (e) {}
      return;
    }
    try {
      try { flow.state = 'DRIVING'; flow.engineStarted = true; } catch (e) {}
      let throttle = Number(input.throttle) || 0;
      let steer = Number(input.steering) || 0;
      if (keys['KeyW'] || keys['ArrowUp']) throttle = 1;
      if (keys['KeyS'] || keys['ArrowDown']) throttle = -1;
      if (keys['KeyA'] || keys['ArrowLeft']) steer = -1;
      if (keys['KeyD'] || keys['ArrowRight']) steer = 1;
      isHornActive = !!(input.horn);
      if (keys['KeyH'] || keys['Space']) isHornActive = true; window.__kanoHornPulse = true;
      if (isHornActive) {
        try {
          let h = document.getElementById('kano-horn-flash');
          if (!h) {
            h = document.createElement('div');
            h.id = 'kano-horn-flash';
            h.style.cssText = 'position:fixed;bottom:240px;right:24px;z-index:60;pointer-events:none;font:900 14px system-ui;color:#00e5ff;text-shadow:0 0 8px #000;';
            document.body.appendChild(h);
          }
          h.textContent = '📢 HONK';
          window.__kanoHornPulse = true;
          try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
          h.style.opacity = '1';
          clearTimeout(window.__hornFlash);
          window.__hornFlash = setTimeout(() => { h.style.opacity = '0'; }, 300);
          // Brief overtake push
          if (kekeController.currentSpeed > 4 && !(window.__hornBoost > performance.now())) {
            window.__hornBoost = performance.now() + 900;
            kekeController.velocity = Math.min(
              kekeController.maxSpeed || 36,
              (kekeController.velocity || 0) + 2.2
            );
          }
        } catch (e) {}
      }

      // Wet road grip when raining
      try {
        const w = weatherManager?.currentWeather || '';
        if (String(w).toUpperCase().includes('RAIN') || String(w).toUpperCase().includes('STORM')) {
          steer *= 0.82;
          if (throttle > 0) throttle *= 0.9;
        }
      } catch (e) {}
      // Load penalty when seats full (kano-run parity)
      try {
        const load = (passengerManager.onBoard?.length || 0) / Math.max(1, passengerManager.capacity || 3);
        if (load > 0.5 && throttle > 0) throttle *= 1 - load * 0.18;
      } catch (e) {}
      // auto pull-over removed (was causing right drift)
      if (Math.abs(steer) < 0.08) steer = 0;
      kekeController.setInput(throttle, steer);
      kekeController.update(delta);
      // Idle curb wait (kano-run)
      try {
        if ((kekeController.currentSpeed || 0) < 0.4) {
          window.__kanoIdleT = (window.__kanoIdleT || 0) + delta;
          if (window.__kanoIdleT > 6 && window.__kanoIdleT < 6.2) {
            showBanner('Waiting for passengers…');
          }
        } else {
          window.__kanoIdleT = 0;
        }
      } catch (e) {}
      // Wrong-way soft warning (dual carriageway: stay on right-ish +x)
      try {
        if (window.__kanoRoadMode !== 'single' && kekeGroup.position.x < -1.5 && kekeController.currentSpeed > 6) {
          window.__wrongWayT = (window.__wrongWayT || 0) + delta;
          if (window.__wrongWayT > 4) {
            window.__wrongWayT = 0;
            showBanner('⚠️ Keep right on dual carriageway');
          }
        } else {
          window.__wrongWayT = 0;
        }
      } catch (e) {}
      // Reverse cue
      if (throttle < -0.5 && (kekeController.velocity || 0) < -0.5) {
        if (!window.__revBanner || performance.now() - window.__revBanner > 2500) {
          window.__revBanner = performance.now();
          showBanner('⏪ Reverse');
        }
      }

      cameraRig.update(delta, kekeController.currentSpeed);

      try { roadSystem.update?.(kekeGroup.position.z); } catch (e) {}
      try { landmarkManager.update?.(kekeGroup.position.z, showBanner); } catch (e) {}
      try { trafficManager.update?.(delta, isHornActive); } catch (e) {}
      // Near-miss skill (kano-run style)
      try {
        const pz = kekeGroup.position.z;
        const px = kekeGroup.position.x;
        const spd = kekeController.currentSpeed || 0;
        if (spd > 8 && trafficManager.vehicles) {
          for (const v of trafficManager.vehicles) {
            if (!v.mesh) continue;
            const dx = Math.abs(v.mesh.position.x - px);
            const dz = Math.abs(v.mesh.position.z - pz);
            if (dx < 2.8 && dz < 5 && dz > 1.2) {
              const id = v.mesh.id || v.mesh.uuid;
              window.__kanoNearMiss = window.__kanoNearMiss || {};
              if (!window.__kanoNearMiss[id] || performance.now() - window.__kanoNearMiss[id] > 4000) {
                window.__kanoNearMiss[id] = performance.now();
                passengerManager.score = (passengerManager.score || 0) + 40;
                if (Math.random() < 0.4) showBanner('Near miss +40');
              }
            }
          }
        }
      } catch (e) {}
      try { roadsideLife?.update?.(kekeGroup.position.z); } catch (e) {}
      try { window.__kanoKenney?.update?.(kekeGroup.position.z); } catch (e) {}
      try { window.__kanoFlyovers?.update?.(kekeGroup.position.z); } catch (e) {}
      try {
        if (window.__kanoGameMode === 'race' || trafficManager.raceMode) {
          const place = trafficManager.getRacePlace?.() || 1;
          let rh = document.getElementById('kano-race-hud');
          if (!rh) {
            rh = document.createElement('div');
            rh.id = 'kano-race-hud';
            rh.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:56;pointer-events:none;font:900 18px system-ui;color:#00e5ff;text-shadow:0 2px 6px #000;';
            document.body.appendChild(rh);
          }
          rh.textContent = '🏁 P' + place;
          // Win: hold P1 for a stretch
          if (place === 1) {
            window.__kanoRaceLead = (window.__kanoRaceLead || 0) + delta;
            if (window.__kanoRaceLead > 12 && !window.__kanoRaceWon) {
              window.__kanoRaceWon = true;
              showBanner('🏆 NAPEP RACE WIN — P1 locked!');
              try { passengerManager.dailyEarnings += 2500; } catch (e) {}
            }
          } else {
            window.__kanoRaceLead = 0;
          }
        }
      } catch (e) {}
      try {
        passengerManager.update?.(delta, (ev) => {
          showBanner(ev);
          if (ev && ev.earnings != null) {
            const earn = document.getElementById('earnings');
            if (earn) earn.innerText = ev.earnings;
          }
          if (ev && ev.type === 'BOARD') {
            try {
              const used = passengerManager.onBoard?.length || 0;
              const max = passengerManager.capacity || 3;
              if (used >= max) showBanner('🪑 FULL LOAD — drive to gold pads');
              else showBanner('🪑 Seats ' + used + '/' + max);
            } catch (e) {}
          }
          if (ev && ev.type === 'DROPOFF') {
            window.__kanoDrops = (window.__kanoDrops || 0) + 1;
            if (window.__kanoGariRush > 0) window.__kanoGariDrops = (window.__kanoGariDrops || 0) + 1;
            try {
              const fareMatch = String(ev.msg || '').match(/₦(\d+)/);
              const fare = fareMatch ? parseInt(fareMatch[1], 10) : 200;
              const before = (missionManager?.shiftGoals || []).map((g) => g.done);
              missionManager?.onDropoff?.(fare);
              _updateMissionHud?.(missionManager);
              const goals = missionManager?.shiftGoals || [];
              goals.forEach((g, i) => {
                if (g.done && !before[i]) showBanner('✓ ' + g.label);
              });
              if (goals.length && goals.every((g) => g.done) && !window.__kanoAllMissionsDone) {
                window.__kanoAllMissionsDone = true;
                const bonus = 600;
                passengerManager.dailyEarnings += bonus;
                showBanner('🎯 All shift missions clear · +₦' + bonus);
              }
            } catch (e) {}

            const combo = passengerManager.combo || 0;
            if (combo === 3) showBanner('🔥 3-drop combo — street legend forming');
            if (combo === 5) showBanner('🔥🔥 5 combo — Kano king shift!');
            if (combo === 8) showBanner('👑 8 combo — RuffNeck status');
          }
          if (ev && (ev.type === 'DROPOFF' || (ev.msg && String(ev.msg).includes('₦')))) {
            try {
              let pop = document.getElementById('kano-fare-pop');
              if (!pop) {
                pop = document.createElement('div');
                pop.id = 'kano-fare-pop';
                pop.style.cssText = 'position:fixed;top:40%;left:50%;transform:translate(-50%,-50%);z-index:70;pointer-events:none;font:900 32px system-ui;color:#69f0ae;text-shadow:0 2px 12px #000;transition:opacity 0.4s;';
                document.body.appendChild(pop);
              }
              pop.textContent = String(ev.msg || 'Fare!').slice(0, 40);
              pop.style.opacity = '1';
              clearTimeout(window.__farePopT);
              window.__farePopT = setTimeout(() => { pop.style.opacity = '0'; }, 1600);
            } catch (e) {}
          }
        });
      } catch (e) {}
      try {
        collisionSystem.update?.(delta, (ev) => {
          const msg = typeof ev === 'string' ? ev : (ev?.msg || '');
          if (msg) showBanner(msg);
          try {
            if (ev && typeof ev === 'object' && ev.shake) {
              cameraRig.setShake?.(Math.min(0.25, ev.shake));
            }
            if (navigator.vibrate && String(msg).toLowerCase().includes('crash')) {
              navigator.vibrate([40, 30, 40]);
            }
          } catch (e) {}
        });
      } catch (e) {}
      try {
        try {
        const f = fuelManager?.fuel ?? 100;
        if (f < 18 && f > 0 && !(window.__lowFuelTip > performance.now())) {
          window.__lowFuelTip = performance.now() + 15000;
          showBanner('⛽ LOW FUEL — find PMS (yellow on radar)');
        }
      } catch (e) {}
      fuelManager.update?.(delta, (ev) => {
          if (ev?.msg) showBanner(ev);
          if (ev?.type === 'OUT_OF_FUEL' && !window.__fuelCrawl) {
            window.__fuelCrawl = true;
            showBanner('🛑 Crawl to PMS — radar yellow blip');
          }
        });
      } catch (e) {}
      try {
        prayerManager?.update?.(window.timeInMinutes, (ev) => {
          if (ev?.msg) showBanner(ev);
        });
      } catch (e) {}
      try { policeEngine.update?.(showBanner, delta); } catch (e) {}
      try { streetEvents.update?.(delta, showBanner); } catch (e) {}
      try {
        fatigue?.update?.(delta, kekeController.currentSpeed, (ev) => {
          if (ev?.msg) showBanner(ev);
        }, false);
      } catch (e) {}
      try { nearMiss?.update?.(delta, showBanner); } catch (e) {}
      try { streetAmbience?.update?.(kekeController?.currentSpeed || 0); } catch (e) {}
      try { pedestrianManager?.update?.(delta); } catch (e) {}
      try { weatherManager?.update?.(delta, kekeGroup.position, showBanner); } catch (e) {}
      try {
        const targets = [];
        (passengerManager.waiting || []).forEach((p) => {
          if (p.mesh) targets.push({ x: p.mesh.position.x, z: p.mesh.position.z, type: 'passenger' });
        });
        try {
          (fuelStations?.stations || fuelStations?.markers || []).forEach((s) => {
            const m = s.mesh || s;
            if (m?.position) targets.push({ x: m.position.x, z: m.position.z, type: 'fuel' });
          });
        } catch (e) {}
        try {
          const cp = policeEngine?.checkpoint || policeEngine?.current;
          if (cp?.position) targets.push({ x: cp.position.x, z: cp.position.z, type: 'checkpoint' });
          else if (cp?.mesh?.position) targets.push({ x: cp.mesh.position.x, z: cp.mesh.position.z, type: 'checkpoint' });
        } catch (e) {}
        radar.update?.(
          { x: kekeGroup.position.x, z: kekeGroup.position.z, rotY: kekeGroup.rotation.y || 0 },
          targets
        );
      } catch (e) {}
      try {
        fuelStations.update?.(delta, kekeGroup.position, kekeController.currentSpeed, showBanner, {
          maintenance,
          batterySys: batterySystem
        });
      } catch (e) {}
      try { batterySystem?.update?.(delta, kekeController.currentSpeed, showBanner); } catch (e) {}
      try { maintenance?.update?.(delta, kekeController.currentSpeed, showBanner); } catch (e) {}
      try {
        const cond = maintenance?.getCondition?.() ?? 100;
        if (cond < 45 && (kekeController.currentSpeed || 0) < 2 && (window.__mechTip || 0) + 15000 < performance.now()) {
          window.__mechTip = performance.now();
          showBanner('🔧 Low condition — M for service ₦800 or cool at PMS');
        }
      } catch (e) {}
      try { signalLights.update?.(delta, throttle < -0.1, steer); } catch (e) {}
      try {
        headlights.update?.(window.timeInMinutes);
        // Night auto-headlights for life-sim
        const h = (window.timeInMinutes || 0) / 60;
        if (h >= 18.5 || h < 6.5) {
          try { headlights.enabled = true; headlights.manual = true; } catch (e) {}
        }
      } catch (e) {}
      try { audioEngine.updateEngine?.(kekeController.currentSpeed, kekeController.maxSpeed); } catch (e) {}

      const kmh = Math.round((kekeController.currentSpeed || 0) * 3.6);
      const spdEl = document.getElementById('speed-display');
      if (spdEl) spdEl.innerText = String(kmh);
      const big = document.getElementById('kano-speed-big');
      try {
        const strip = document.getElementById('kano-life-strip');
        if (strip) {
          const pax = (passengerManager.onBoard?.length || 0);
          const cap = passengerManager.capacity || 3;
          const cond = maintenance?.getCondition?.() ?? 100;
          const heat = Math.round(window.__kanoHeat || 0);
          const radio = window.__kanoRadioName || 'RADIO OFF';
          const km = (Math.abs(kekeGroup.position.z || 0) / 1000).toFixed(2);
          let status = 'OK';
          if (cond < 40 || heat > 60) status = 'WARN';
          if (cond < 25 || heat > 80) status = 'CRIT';
          if ((fuelManager?.fuel ?? 100) < 15) status = 'LOW FUEL';
          const combo = passengerManager.combo || 0;
          const drops = window.__kanoDrops || 0;
          let extra = drops ? (' · ↓' + drops) : '';
          if (window.__kanoTimeAttack > 0) {
            const s = Math.ceil(window.__kanoTimeAttack);
            const mm = Math.floor(s / 60);
            const ss = String(s % 60).padStart(2, '0');
            extra += ' · ⏱' + mm + ':' + ss;
          }
          if (window.__kanoFuelChallenge) {
            extra += ' · F' + Math.round(fuelManager?.fuel ?? 0) + '%';
          }
          strip.textContent = km + 'km · PAX ' + pax + '/' + cap + ' · x' + combo + ' · ' + status + ' · H' + heat + extra;
          try {
            const lives = missionManager?.lives ?? 3;
            const h = document.getElementById('kano-hearts');
            if (h) {
              const lv = missionManager?.level || 1;
              h.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)) + ' · L' + lv;
            }
          } catch (e) {}

        }
      } catch (e) {}
      if (big) {
        const ml = document.getElementById('kano-mission-line');
        const main = kmh + ' km/h';
        if (ml) {
          big.childNodes[0].textContent = main;
          try {
            const g = (missionManager?.shiftGoals || []).find((x) => !x.done);
            ml.textContent = g ? g.label + ' ' + Math.min(g.progress, g.target) + '/' + g.target : 'Missions clear';
          } catch (e) { ml.textContent = ''; }
        } else {
          big.textContent = main;
        }
      }
      try {
        dashHud.update?.({
          speed: kmh,
          cash: passengerManager.dailyEarnings,
          fuel: fuelManager?.fuel ?? 100,
          seatsUsed: passengerManager.onBoard?.length || 0,
          seatsMax: passengerManager.capacity || 3,
          lives: missionManager?.lives ?? 3,
          route: document.getElementById('route-name-display')?.textContent || 'Kano',
          missionsText: missionManager?.getHudText?.() || '',
          weather: 'CLEAR',
          shiftTime: shiftElapsed || 0,
          startCash: shiftStartCash || 0,
          notice: (() => {
            const goal = 3000;
            const cash = passengerManager.dailyEarnings || 0;
            const left = Math.max(0, goal - cash);
            const base = passengerManager.getHudStatus?.() || null;
            if (left > 0 && cash > 0) return (base ? base + ' · ' : '') + 'Goal ₦' + goal + ' (₦' + left + ' left)';
            if (cash >= goal) return (base ? base + ' · ' : '') + '✅ Daily goal hit';
            return base;
          })()
        });
      } catch (e) {}

      shiftElapsed = (shiftElapsed || 0) + delta;
      if (window.__kanoTimeAttack > 0) {
        window.__kanoTimeAttack -= delta;
        if (window.__kanoTimeAttack <= 0) {
          window.__kanoTimeAttack = 0;
          showBanner('Time up — settling');
          try { window.__kanoEndShift?.(); } catch (e) {}
        }
      }

      // Engine heat: cool when slow, climb when sustained high speed
      try {
        const spd = kekeController.currentSpeed || 0;
        if (spd > 16) window.__kanoHeat = Math.min(100, (window.__kanoHeat || 0) + delta * 2.2);
        else if (spd < 4) window.__kanoHeat = Math.max(0, (window.__kanoHeat || 0) - delta * 1.1);
        else window.__kanoHeat = Math.max(0, (window.__kanoHeat || 0) - delta * 0.25);
      } catch (e) {
        window.__kanoHeat = Math.max(0, (window.__kanoHeat || 0) - delta * 0.35);
      }

      if ((window.__kanoHeat || 0) > 70 && !(window.__heatWarn > performance.now())) {
        window.__heatWarn = performance.now() + 20000;
        showBanner('HEAT high — cool off, stop running KAROTA');
      }

      window.__kanoPotholeT = (window.__kanoPotholeT || 0) + delta;
      if (window.__kanoPotholeT > 7 && (kekeController.currentSpeed || 0) > 10) {
        window.__kanoPotholeT = 0;
        const chance = window.__kanoPotholeHard ? 0.35 : 0.18;
        if (Math.random() < chance) {
          try {
            cameraRig.setShake?.(0.2);
            if (typeof maintenance !== 'undefined' && maintenance) {
              maintenance.tyreHealth = Math.max(20, (maintenance.tyreHealth || 100) - 8);
              maintenance.engineTemp = Math.min(120, (maintenance.engineTemp || 80) + 4);
            }
            kekeController.velocity *= 0.82;
            showBanner('Pothole! Slow down');
          } catch (e) {}
        }
      }


      // Distance milestones (life-sim / career)
      try {
        const z = Math.abs(kekeGroup.position.z || 0);
        window.__kanoDistBonus = window.__kanoDistBonus || 0;
        const thresholds = [500, 1200, 2500, 4000];
        for (const th of thresholds) {
          if (z > th && window.__kanoDistBonus < th) {
            window.__kanoDistBonus = th;
            const bonus = 200 + Math.floor(th / 20);
            passengerManager.dailyEarnings += bonus;
            showBanner('📍 ' + th + 'm along route · +₦' + bonus);
          }
        }
      } catch (e) {}

      window.__kanoAutoSave = (window.__kanoAutoSave || 0) + delta;
      if (window.__kanoAutoSave > 45) {
        window.__kanoAutoSave = 0;
        try {
          SaveSystem.saveGame({
            cash: passengerManager.dailyEarnings,
            currentLevel: missionManager?.level || 1,
            savings: window.__kanoSavings || 0
          });
          window.__kanoSaveCount = (window.__kanoSaveCount || 0) + 1;
          if (window.__kanoSaveCount % 4 === 0) {
            showBanner('💾 Progress saved');
          }
        } catch (e) {}
      }

      // Real-life Kano ambient flavour
      window.__kanoLifeT = (window.__kanoLifeT || 0) + delta;
      if (window.__kanoLifeT > (window.__kanoFreeRoam ? 55 : 42)) {
        window.__kanoLifeT = 0;
        const lines = [
          '📢 "Keke! Sabon Gari!"',
          '🕌 Maghrib soon — watch the road',
          '🛒 Market traffic near Kantin Kwari',
          '⛽ PMS queue at the next junction',
          '🚓 KAROTA may check papers ahead',
          '🌧️ Dust on the dual carriageway',
          '🚌 Danfo blocking the slow lane',
          '📻 Indomie keep the driver strong',
          '📻 Gino — taste don land for Kano',
          '📢 "Naibawa straight! Hotoro!"',
          '🛒 Kurmi market busy — expect slow traffic'
        ];
        if (Math.random() < 0.45) showBanner(lines[Math.floor(Math.random() * lines.length)]);
        else {
          try {
            const np = passengerManager.nearestPrompt || passengerManager.getHudStatus?.();
            if (np) showBanner('👂 ' + np);
          } catch (e) {}
        }
        // Occasional Gari Rush micro-challenge
        if (Math.random() < 0.22 && !window.__kanoGariRush) {
          window.__kanoGariRush = 45; // seconds
          window.__kanoGariDrops = 0;
          showBanner('⚡ GARI RUSH: drop 2 passengers in 45s!');
        }
      }
      if (window.__kanoGariRush > 0) {
        window.__kanoGariRush -= delta;
        if (window.__kanoGariRush <= 0) {
          window.__kanoGariRush = 0;
          if ((window.__kanoGariDrops || 0) >= 2) {
            passengerManager.dailyEarnings += 800;
            showBanner('⚡ GARI RUSH CLEAR · +₦800');
          } else {
            showBanner('⚡ Gari Rush failed');
          }
        }
      }

      timeAccum += delta;
      if (timeAccum > 0.5) {
        timeAccum = 0;
        window.timeInMinutes = (window.timeInMinutes + 0.4) % 1440;
        // Sky/fog tint by hour
        try {
          if (scene.fog) {
            const h = (window.timeInMinutes / 60) % 24;
            let col = 0x87b5d9; // day
            if (h >= 5.5 && h < 7) col = 0xffb074; // dawn
            else if (h >= 17.5 && h < 19) col = 0xff8a50; // dusk
            else if (h >= 19 || h < 5.5) col = 0x1a237e; // night
            if (!window.__kanoNightAnnounced && h >= 19 && h < 19.5) {
              window.__kanoNightAnnounced = true;
              showBanner('Night shift — fares up, fog in, headlights on');
            }
            if (h >= 6 && h < 18) window.__kanoNightAnnounced = false;
            scene.fog.color.setHex(col);
            if (scene.background && scene.background.isColor) scene.background.setHex(col);
            else scene.background = new THREE.Color(col);
            // Tighter fog at night for visibility challenge
            if (h >= 19 || h < 5.5) {
              scene.fog.near = 40;
              scene.fog.far = 140;
            } else {
              scene.fog.near = 70;
              scene.fog.far = 220;
            }
          }
        } catch (e) {}
      }
    } catch (err) {
      console.warn('frame', err);
    }
    try {
        if (window.__kanoWantBloom && typeof composer !== 'undefined' && composer.render) composer.render();
        else renderer.render(scene, camera);
      } catch (e) {}
    window.__lastFrameMs = performance.now() - frameStart;
  };
  // minimalAnimate already running – hands off to fullFrame
}


bootstrap().catch((e) => {
  console.error('bootstrap failed', e);
  try { hideLoading(); } catch (err) {}
  showBanner('Fallback mode — press Start Shift');
  const b = document.getElementById('start-game-btn');
  if (b) {
    b.disabled = false;
    b.style.opacity = '1';
    b.textContent = 'Start Shift';
  }
  if (typeof window.__kanoStartShift !== 'function') {
    window.__kanoStartShift = () => {
    // RC1 ensure models on start
    try { window.__kanoApplyModels?.(); } catch (e) {}
    // RC_START_MODEL_WATCH
    setTimeout(() => {
      try {
        if (!(window.__kanoRC?.traffic > 0)) {
          window.__kanoApplyModels?.();
          window.__kanoShowModelPanel?.([
            'Still no traffic GLBs',
            'Test: open /assets/models/keke.glb',
            'Must be 200 on Vercel public folder'
          ]);
        }
      } catch (e) {}
    }, 3500);
      try {
        gameStarted = true;
        const menu = document.getElementById('main-menu-overlay');
        if (menu) menu.style.display = 'none';
        const mc = document.getElementById('mobile-controls-overlay');
        if (mc) mc.style.display = 'block';
        showBanner('🚗 Drive (fallback)');
      } catch (err) {
        showBanner('Refresh the page');
      }
    };
  }
  if (window.__kanoStartQueued) {
    window.__kanoStartQueued = false;
    try { window.__kanoStartShift(); } catch (err) {}
  }
});

// Safety: if bootstrap never finishes in 3s, still allow start
setTimeout(() => {
  const b = document.getElementById('start-game-btn');
  if (b) { b.disabled = false; b.style.opacity = '1'; b.textContent = 'Start Shift'; }
  if (typeof window.__kanoStartShift !== 'function') {
    window.__kanoStartShift = () => {
    // RC1 ensure models on start
    try { window.__kanoApplyModels?.(); } catch (e) {}
    // RC_START_MODEL_WATCH
    setTimeout(() => {
      try {
        if (!(window.__kanoRC?.traffic > 0)) {
          window.__kanoApplyModels?.();
          window.__kanoShowModelPanel?.([
            'Still no traffic GLBs',
            'Test: open /assets/models/keke.glb',
            'Must be 200 on Vercel public folder'
          ]);
        }
      } catch (e) {}
    }, 3500);
      gameStarted = true;
      const menu = document.getElementById('main-menu-overlay');
      if (menu) menu.style.display = 'none';
      showBanner('🚗 Limited mode — refresh if world empty');
    };
  }
}, 3000);

window.addEventListener('resize', () => {
  try {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (typeof composer !== 'undefined' && composer?.setSize) {
      composer.setSize(window.innerWidth, window.innerHeight);
    }
  } catch (e) {}
});
