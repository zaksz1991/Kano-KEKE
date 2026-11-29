import * as THREE from 'three';

/**
 * Sidewalk pedestrians – uses pedestrian.glb when available
 */
export class PedestrianManager {
  constructor(scene, kekeController, assetManager) {
    this.scene = scene;
    this.keke = kekeController;
    this.assets = assetManager;
    this.pedestrians = [];
    this.template = null;
    this.ready = false;
    this.maxPeds = /Android|iPhone|Mobile/i.test(navigator.userAgent) ? 10 : 16;
    this._timer = 0;
  }

  async init() {
    this.ready = true;
    try {
      if (this.assets?.enableNetwork) this.assets.enableNetwork();
      for (const path of [
        '/assets/models/pedestrian.glb',
        '/assets/models/characters/pedestrian.glb',
        '/assets/models/vehicles/pedestrian.glb'
      ]) {
        this.template = await this.assets.loadGLB(path, { scale: 1.15, timeoutMs: 15000 });
        if (this.template) {
          console.log('[Peds] ready', path);
          break;
        }
      }
      const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
      if (!isMobile) {
        for (const path of [
          '/assets/models/women_in_hijab.glb',
          '/assets/models/characters/women_in_hijab.glb'
        ]) {
          try {
            this.hijab = await this.assets.loadGLB(path, { scale: 1.05, timeoutMs: 18000 });
            if (this.hijab) {
              console.log('[Peds] hijab', path);
              break;
            }
          } catch (e) {
            this.hijab = null;
          }
        }
      }
    } catch (e) {
      console.warn('[Peds]', e);
    }
    for (let i = 0; i < 8; i++) this._spawn(true);
  }

  async initModels() {
    return this.init();
  }

  _makeMesh() {
    const src = this.hijab && Math.random() < 0.4 ? this.hijab : this.template;
    if (!src) return null;
    try {
      return src.clone(true);
    } catch (e) {
      return null;
    }
  }

  _spawn(initial) {
    if (this.pedestrians.length >= this.maxPeds) return;
    if (!this.template && !this.hijab) return; // GLB only — no capsules
    const mesh = this._makeMesh();
    if (!mesh) return;
    const playerZ = this.keke?.group?.position.z || 0;
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side * (9.2 + Math.random() * 2.0);
    const z = initial ? playerZ + 8 + Math.random() * 70 : playerZ + 50 + Math.random() * 80;
    mesh.position.set(x, 0, z);
    mesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    try { mesh.scale.multiplyScalar(1.35); } catch (e) {}
    this.scene.add(mesh);
    this.pedestrians.push({
      mesh,
      side,
      speed: 0.6 + Math.random() * 0.8,
      baseX: x
    });
  }

  update(delta) {
    if (!this.ready) return;
    const dt = Math.min(delta, 0.05);
    const playerZ = this.keke?.group?.position.z || 0;
    this._timer += dt;
    if (this._timer > 2.5) {
      this._timer = 0;
      this._spawn(false);
    }
    this.pedestrians.forEach((p) => {
      // Walk along roadside in Z
      p.mesh.position.z += p.speed * dt * (Math.random() > 0.5 ? 1 : 0.3);
      p.mesh.position.x = p.baseX + Math.sin(performance.now() * 0.001 + p.baseX) * 0.15;
      p.mesh.visible = Math.abs(p.mesh.position.z - playerZ) < 120;
      if (p.mesh.position.z < playerZ - 40 || p.mesh.position.z > playerZ + 200) {
        p.mesh.position.z = playerZ + 80 + Math.random() * 50;
        p.side = Math.random() > 0.5 ? 1 : -1;
        p.baseX = p.side * (10.5 + Math.random() * 2.5);
        p.mesh.position.x = p.baseX;
        p.mesh.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    });
  }
}
