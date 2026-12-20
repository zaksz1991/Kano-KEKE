import * as THREE from 'three';
import { fitModel, snapToGround } from './GlbGroundFit.js';

/**
 * Traffic uses ONLY loaded GLBs — no box / AI polygon placeholders.
 */
export class DynamicTrafficManager {
  constructor(scene, kekeController, assetManager) {
    this.scene = scene;
    this.player = kekeController;
    this.assets = assetManager;
    this.vehicles = [];
    this.maxVehicles = /Android|iPhone|Mobile/i.test(navigator.userAgent) ? 4 : 8;
    this.ready = false;
    this.raceMode = false;
    this.templates = { keke: [], okada: [], car: [] };
    this._kekeTpl = null;
    this.loadedCount = 0;
    this.loadLog = [];
    this.lastLoadMs = 0;
  }

  _pickKind() {
    if (this.raceMode) return 'keke';
    const r = Math.random();
    if (r < 0.5) return 'keke';
    if (r < 0.7) return 'okada';
    return 'car';
  }

  _normalize(mesh, kind) {
    const targetLength = kind === 'okada' ? 2.0 : kind === 'keke' ? 2.7 : 4.4;
    const targetHeight = kind === 'okada' ? 1.3 : kind === 'keke' ? 1.85 : 1.6;
    fitModel(mesh, { targetLength, targetHeight: 0, maxHeight: kind === 'car' ? 2.2 : 2.4 });
    // Prefer length for vehicles; second pass height cap
    try {
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 2.5) {
        mesh.scale.multiplyScalar(2.0 / size.y);
        mesh.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(mesh);
        mesh.position.y -= box2.min.y;
      }
    } catch (e) {}
    return mesh;
  }

  /** GLB only — returns null if none loaded (no boxes) */
  _meshFor(preferKeke = false) {
    const kind = preferKeke || this.raceMode ? 'keke' : this._pickKind();

    const tryPool = (arr, k) => {
      if (!arr || !arr.length) return null;
      try {
        return { mesh: arr[Math.floor(Math.random() * arr.length)].clone(true), kind: k };
      } catch (e) {
        return null;
      }
    };

    if (kind === 'keke') {
      if (this._kekeTpl) {
        try {
          return { mesh: this._kekeTpl.clone(true), kind: 'keke' };
        } catch (e) {}
      }
      const m = tryPool(this.templates.keke, 'keke');
      if (m) return m;
    }
    if (kind === 'okada') {
      const m = tryPool(this.templates.okada, 'okada');
      if (m) return m;
    }
    // car or fallback to any real GLB
    let m = tryPool(this.templates.car, 'car');
    if (m) return m;
    m = tryPool(this.templates.keke, 'keke');
    if (m) return m;
    m = tryPool(this.templates.okada, 'okada');
    if (m) return m;
    return null; // no placeholder
  }

  _laneX(opposite) {
    if (opposite) return Math.random() > 0.5 ? -3.2 : -5.4;
    return Math.random() > 0.5 ? 3.2 : 5.4;
  }

  init() {
    this.ready = true;
    // Only spawn after GLBs if possible; empty ok until loadRealModels
  }

  _allPaths() {
    // All vehicle GLBs present in repo + GitHub optional names
    return [
      { path: '/assets/models/keke.glb', kind: 'keke' },
      { path: '/assets/models/okada.glb', kind: 'okada' },
      { path: '/assets/models/traffic_vehicle.glb', kind: 'car' },
      { path: '/assets/models/Mitsubishi_L200.glb', kind: 'car' },
      { path: '/assets/models/Car.glb', kind: 'car' },
      { path: '/assets/models/Taxi.glb', kind: 'car' },
      { path: '/assets/models/SUV.glb', kind: 'car' },
      { path: '/assets/models/police_car.glb', kind: 'car' },
      { path: '/assets/models/car_2.glb', kind: 'car' },
      { path: '/assets/models/sports_car.glb', kind: 'car' },
      { path: '/assets/models/sports_car2.glb', kind: 'car' },
      { path: '/assets/models/vehicles/keke.glb', kind: 'keke' },
      { path: '/assets/models/vehicles/okada.glb', kind: 'okada' },
      { path: '/assets/models/vehicles/Mitsubishi_L200.glb', kind: 'car' },
      { path: '/assets/models/vehicles/Car.glb', kind: 'car' },
      { path: '/assets/models/vehicles/Taxi.glb', kind: 'car' },
      { path: '/assets/models/vehicles/SUV.glb', kind: 'car' },
      { path: '/assets/models/vehicles/police_car.glb', kind: 'car' },
      { path: '/assets/models/traffic_vehicle%20(2).glb', kind: 'car' }
    ];
  }

  async loadRealModels() {
    if (!this.assets) return 0;
    this.assets.enableNetwork?.();
    const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
    const timeoutMs = isMobile ? 12000 : 16000;
    this.loadedCount = 0;
    this.loadLog = [];
    const t0 = performance.now();
    const tried = new Set();

    for (const c of this._allPaths()) {
      if (tried.has(c.path)) continue;
      const kc = this.templates.keke.length;
      const oc = this.templates.okada.length;
      const cc = this.templates.car.length;
      if (c.kind === 'keke' && kc >= 3) continue;
      if (c.kind === 'okada' && oc >= 3) continue;
      if (c.kind === 'car' && cc >= 10) continue;

      tried.add(c.path);
      const start = performance.now();
      try {
        const mesh = await this.assets.loadGLB(c.path, { scale: 1, timeoutMs });
        const ms = Math.round(performance.now() - start);
        if (!mesh) {
          this.loadLog.push({ path: c.path, ok: false, ms });
          continue;
        }
        this._normalize(mesh, c.kind);
        if (c.kind === 'keke') {
          this._kekeTpl = mesh;
          this.templates.keke.push(mesh);
        } else if (c.kind === 'okada') {
          this.templates.okada.push(mesh);
        } else {
          this.templates.car.push(mesh);
        }
        this.loadedCount++;
        this.loadLog.push({ path: c.path, ok: true, ms, kind: c.kind });
        console.log('[Traffic] ' + ms + 'ms OK', c.kind, c.path);
        await new Promise((r) => setTimeout(r, 0));
      } catch (e) {
        this.loadLog.push({ path: c.path, ok: false, ms: Math.round(performance.now() - start) });
      }
    }

    this.lastLoadMs = Math.round(performance.now() - t0);
    console.log('[Traffic] GLB only', this.loadedCount, 'in', this.lastLoadMs, 'ms');

    // Clear any old meshes and respawn GLB-only
    this.vehicles.forEach((v) => {
      try {
        this.scene.remove(v.mesh);
      } catch (e) {}
    });
    this.vehicles = [];
    const n = Math.min(this.maxVehicles, Math.max(4, this.loadedCount > 0 ? 8 : 0));
    for (let i = 0; i < n; i++) this._spawn(true);

    return this.loadedCount;
  }

  startRace(count = 7) {
    this.raceMode = true;
    this.maxVehicles = Math.max(this.maxVehicles, count);
    this.vehicles.forEach((v) => {
      try {
        this.scene.remove(v.mesh);
      } catch (e) {}
    });
    this.vehicles = [];
    for (let i = 0; i < count; i++) this._spawn(true);
  }

  _spawn(initial) {
    const got = this._meshFor(this.raceMode);
    if (!got) return; // NO PLACEHOLDER
    const { mesh, kind } = got;
    const opposite = this.raceMode ? false : Math.random() < 0.12;
    const lane = this._laneX(opposite);
    const playerZ = this.player?.group?.position.z || 0;
    const z = initial ? playerZ + 30 + Math.random() * 90 : playerZ + 90 + Math.random() * 70;
    snapToGround(mesh, lane, z, opposite ? Math.PI : 0);
    mesh.traverse((n) => { if (n.isMesh) n.frustumCulled = true; });
    this.scene.add(mesh);
    const base = kind === 'okada' ? 14 : kind === 'keke' ? 11 : 9;
    this.vehicles.push({
      mesh,
      kind,
      speed: opposite ? -(base + Math.random() * 5) : base + Math.random() * 7,
      laneX: lane,
      opposite,
      rival: this.raceMode
    });
  }

  update(delta, horn) {
    if (!this.ready) return;
    if (this.loadedCount === 0 && !this.templates.car.length && !this.templates.keke.length) return;
    while (this.vehicles.length < Math.min(this.maxVehicles, this.raceMode ? 6 : this.maxVehicles)) {
      this._spawn(false);
    }
    const playerZ = this.player.group.position.z;
    const pSpeed = this.player.currentSpeed || 0;
    const dt = Math.min(delta, 0.05);

    this.vehicles.forEach((v) => {
      if (v.rival && this.raceMode) {
        const target = 10 + Math.min(12, pSpeed * 0.42);
        v.speed += (target - v.speed) * 0.03;
      }
      v.mesh.position.z += v.speed * dt;
      v.mesh.position.x = THREE.MathUtils.lerp(v.mesh.position.x, v.laneX, 0.08);
      if (horn && Math.abs(v.mesh.position.z - playerZ) < 35) {
        const away = Math.sign(v.laneX) || 1;
        v.mesh.position.x = THREE.MathUtils.lerp(v.mesh.position.x, v.laneX + away * 0.6, 0.1);
      }
      v.mesh.rotation.y = v.opposite ? Math.PI : 0;
      v.mesh.visible = Math.abs(v.mesh.position.z - playerZ) < 180;

      if (v.mesh.position.z < playerZ - 55 || v.mesh.position.z > playerZ + 280) {
        try {
          this.scene.remove(v.mesh);
        } catch (e) {}
        const next = this._meshFor(this.raceMode);
        if (!next) return;
        v.mesh = next.mesh;
        v.kind = next.kind;
        v.opposite = this.raceMode ? false : Math.random() < 0.12;
        v.laneX = this._laneX(v.opposite);
        const b = v.kind === 'okada' ? 14 : v.kind === 'keke' ? 11 : 9;
        v.speed = v.opposite ? -(b + Math.random() * 5) : b + Math.random() * 7;
        v.mesh.position.set(v.laneX, 0, playerZ + 100 + Math.random() * 50);
        v.mesh.rotation.set(0, v.opposite ? Math.PI : 0, 0);
        this.scene.add(v.mesh);
      }
    });
  }
}
