import * as THREE from 'three';

/**
 * Sidewalk pedestrians — GLB only, clamped human scale (mobile-safe density)
 */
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
    this.maxPeds = this.isMobile ? 6 : 12;
    this._timer = 0;
  }

  /** Fit character to ~1.6m — never allow giant models */
  _normalize(root) {
    if (!root) return root;
    try {
      root.scale.set(1, 1, 1);
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;
      const h = Math.max(size.y, 0.01);
      let s = 1.6 / h;
      // Clamp: reject insane scales from bad bounds
      if (s > 8) s = 1.6 / Math.max(h, 0.5);
      s = THREE.MathUtils.clamp(s, 0.15, 3.5);
      root.scale.setScalar(s);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      root.position.y -= box2.min.y;
      root.position.x = 0;
      root.position.z = 0;
    } catch (e) {}
    return root;
  }

  async init() {
    this.ready = true;
    try {
      this.assets?.enableNetwork?.();
      for (const path of [
        '/assets/models/pedestrian.glb',
        '/assets/models/characters/pedestrian.glb'
      ]) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 18000 });
        if (mesh) {
          this.template = this._normalize(mesh);
          console.log('[Peds] OK pedestrian');
          break;
        }
      }
      // Hijab is heavy — load but hard-cap scale; fewer on mobile
      for (const path of [
        '/assets/models/women_in_hijab.glb',
        '/assets/models/characters/women_in_hijab.glb'
      ]) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 16000 });
        if (mesh) {
          this.hijab = this._normalize(mesh);
          // Extra safety: if still taller than 2.2m world units, shrink again
          try {
            this.hijab.updateMatrixWorld(true);
            const b = new THREE.Box3().setFromObject(this.hijab);
            const sz = new THREE.Vector3();
            b.getSize(sz);
            if (sz.y > 2.2) {
              this.hijab.scale.multiplyScalar(1.8 / sz.y);
              this.hijab.updateMatrixWorld(true);
              const b2 = new THREE.Box3().setFromObject(this.hijab);
              this.hijab.position.y -= b2.min.y;
            }
          } catch (e) {}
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
      const n = this.isMobile ? 4 : 8;
      for (let i = 0; i < n; i++) this._spawn(true);
    }
  }

  async initModels() {
    return this.init();
  }

  _makeMesh() {
    // Prefer lighter pedestrian.glb; hijab at most 25% and only if scaled
    const useH = this.hijab && this.template ? Math.random() < 0.25 : !!this.hijab;
    const src = useH ? this.hijab : this.template;
    if (!src) return null;
    try {
      const m = src.clone(true);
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
    const x = side * (9.0 + Math.random() * 1.5);
    const z = initial ? playerZ + 8 + Math.random() * 50 : playerZ + 45 + Math.random() * 60;
    mesh.position.set(x, 0, z);
    mesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    this.scene.add(mesh);
    this.pedestrians.push({ mesh, side, speed: 0.6 + Math.random() * 0.7, baseX: x });
  }

  update(delta) {
    if (!this.ready || (!this.template && !this.hijab)) return;
    const dt = Math.min(delta, 0.05);
    const playerZ = this.keke?.group?.position.z || 0;
    this._timer += dt;
    if (this._timer > (this.isMobile ? 3.2 : 2.0)) {
      this._timer = 0;
      this._spawn(false);
    }
    this.pedestrians.forEach((p) => {
      p.mesh.position.z += p.speed * dt * 0.7;
      p.mesh.position.x = p.baseX;
      p.mesh.visible = Math.abs(p.mesh.position.z - playerZ) < 100;
      if (p.mesh.position.z < playerZ - 30 || p.mesh.position.z > playerZ + 180) {
        p.mesh.position.z = playerZ + 60 + Math.random() * 40;
        p.side = Math.random() > 0.5 ? 1 : -1;
        p.baseX = p.side * (9.0 + Math.random() * 1.5);
        p.mesh.position.x = p.baseX;
        p.mesh.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    });
  }
}
