import * as THREE from 'three';
import { fitModel, snapToGround } from './GlbGroundFit.js';

export class PedestrianManager {
  constructor(scene, kekeController, assetManager) {
    this.scene = scene;
    this.keke = kekeController;
    this.assets = assetManager;
    this.pedestrians = [];
    this.template = null;
    this.hijab = null;
    this.ready = false;
    this.isMobile = /Android|iPhone|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;
    this.maxPeds = this.isMobile ? 5 : 10;
    this._timer = 0;
  }

  async init() {
    this.ready = true;
    try {
      this.assets?.enableNetwork?.();
      for (const path of ['/assets/models/pedestrian.glb', '/assets/models/characters/pedestrian.glb']) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 18000 });
        if (mesh) {
          this.template = fitModel(mesh, { targetHeight: 1.65, maxHeight: 1.75 });
          console.log('[Peds] OK pedestrian');
          break;
        }
      }
      for (const path of ['/assets/models/women_in_hijab.glb', '/assets/models/characters/women_in_hijab.glb']) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 16000 });
        if (mesh) {
          this.hijab = fitModel(mesh, { targetHeight: 1.6, maxHeight: 1.7 });
          console.log('[Peds] OK hijab');
          break;
        }
      }
    } catch (e) {
      console.warn('[Peds]', e);
    }
    this.pedestrians.forEach((p) => {
      try {
        this.scene.remove(p.mesh);
      } catch (e) {}
    });
    this.pedestrians = [];
    if (this.template || this.hijab) {
      for (let i = 0; i < (this.isMobile ? 3 : 6); i++) this._spawn(true);
    }
  }

  async initModels() {
    return this.init();
  }

  _makeMesh() {
    const useH = this.hijab && this.template ? Math.random() < 0.2 : !!this.hijab;
    const src = useH ? this.hijab : this.template;
    if (!src) return null;
    try {
      const m = src.clone(true);
      fitModel(m, { targetHeight: useH ? 1.6 : 1.65, maxHeight: 1.75 });
      m.userData.isGlb = true;
      return m;
    } catch (e) {
      return null;
    }
  }

  _spawn(initial) {
    if (this.pedestrians.length >= this.maxPeds) return;
    if (!this.template && !this.hijab) return;
    const mesh = this._makeMesh();
    if (!mesh) return;
    const playerZ = this.keke?.group?.position.z || 0;
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side * (9.0 + Math.random() * 1.4);
    const z = initial ? playerZ + 10 + Math.random() * 45 : playerZ + 50 + Math.random() * 55;
    const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    snapToGround(mesh, x, z, rotY);
    this.scene.add(mesh);
    this.pedestrians.push({ mesh, side, speed: 0.55 + Math.random() * 0.6, baseX: x });
  }

  update(delta) {
    if (!this.ready || (!this.template && !this.hijab)) return;
    const dt = Math.min(delta, 0.05);
    const playerZ = this.keke?.group?.position.z || 0;
    this._timer += dt;
    if (this._timer > (this.isMobile ? 3.5 : 2.2)) {
      this._timer = 0;
      this._spawn(false);
    }
    this.pedestrians.forEach((p) => {
      p.mesh.position.z += p.speed * dt * 0.65;
      p.mesh.position.x = p.baseX;
      // keep grounded if something moved y
      if (p.mesh.position.y < -0.5 || p.mesh.position.y > 0.5) {
        snapToGround(p.mesh, p.mesh.position.x, p.mesh.position.z, p.mesh.rotation.y);
      }
      p.mesh.visible = Math.abs(p.mesh.position.z - playerZ) < 90;
      if (p.mesh.position.z < playerZ - 25 || p.mesh.position.z > playerZ + 160) {
        p.side = Math.random() > 0.5 ? 1 : -1;
        p.baseX = p.side * (9.0 + Math.random() * 1.4);
        const rotY = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
        snapToGround(p.mesh, p.baseX, playerZ + 55 + Math.random() * 35, rotY);
      }
    });
  }
}
