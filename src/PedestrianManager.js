import * as THREE from 'three';

/**
 * Sidewalk pedestrians — GLB only (pedestrian.glb / women_in_hijab.glb)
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
    this.maxPeds = /Android|iPhone|Mobile/i.test(navigator.userAgent) ? 12 : 18;
    this._timer = 0;
  }

  _normalize(root) {
    if (!root) return root;
    try {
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
      const targetH = 1.7;
      root.scale.multiplyScalar(targetH / h);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      root.position.y -= box2.min.y;
    } catch (e) {}
    return root;
  }

  async init() {
    this.ready = true;
    try {
      this.assets?.enableNetwork?.();
      const paths = [
        '/assets/models/pedestrian.glb',
        '/assets/models/characters/pedestrian.glb',
        '/assets/models/vehicles/pedestrian.glb'
      ];
      for (const path of paths) {
        const t0 = performance.now();
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 18000 });
        const ms = Math.round(performance.now() - t0);
        if (mesh) {
          this.template = this._normalize(mesh);
          console.log('[Peds] OK', path, ms + 'ms');
          break;
        }
        console.warn('[Peds] miss', path, ms + 'ms');
      }
      for (const path of [
        '/assets/models/women_in_hijab.glb',
        '/assets/models/characters/women_in_hijab.glb'
      ]) {
        const t0 = performance.now();
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 20000 });
        const ms = Math.round(performance.now() - t0);
        if (mesh) {
          this.hijab = this._normalize(mesh);
          console.log('[Peds] hijab OK', path, ms + 'ms');
          break;
        }
        console.warn('[Peds] hijab miss', path, ms + 'ms');
      }
    } catch (e) {
      console.warn('[Peds]', e);
    }
    // Clear empty and spawn only with GLBs
    this.pedestrians.forEach((p) => {
      try {
        this.scene.remove(p.mesh);
      } catch (e) {}
    });
    this.pedestrians = [];
    if (this.template || this.hijab) {
      for (let i = 0; i < Math.min(10, this.maxPeds); i++) this._spawn(true);
    } else {
      console.warn('[Peds] NO GLB — none will spawn (no placeholders)');
    }
  }

  async initModels() {
    return this.init();
  }

  _makeMesh() {
    const useH = this.hijab && Math.random() < 0.45;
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
    // Closer to road so camera sees them
    const x = side * (8.6 + Math.random() * 1.8);
    const z = initial ? playerZ + 6 + Math.random() * 55 : playerZ + 40 + Math.random() * 70;
    mesh.position.set(x, 0, z);
    mesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    this.scene.add(mesh);
    this.pedestrians.push({
      mesh,
      side,
      speed: 0.7 + Math.random() * 0.9,
      baseX: x
    });
  }

  update(delta) {
    if (!this.ready) return;
    if (!this.template && !this.hijab) return;
    const dt = Math.min(delta, 0.05);
    const playerZ = this.keke?.group?.position.z || 0;
    this._timer += dt;
    if (this._timer > 1.8) {
      this._timer = 0;
      this._spawn(false);
    }
    this.pedestrians.forEach((p) => {
      p.mesh.position.z += p.speed * dt * (Math.random() > 0.45 ? 1 : 0.35);
      p.mesh.position.x = p.baseX + Math.sin(performance.now() * 0.001 + p.baseX) * 0.12;
      p.mesh.visible = Math.abs(p.mesh.position.z - playerZ) < 140;
      if (p.mesh.position.z < playerZ - 35 || p.mesh.position.z > playerZ + 220) {
        p.mesh.position.z = playerZ + 70 + Math.random() * 40;
        p.side = Math.random() > 0.5 ? 1 : -1;
        p.baseX = p.side * (8.6 + Math.random() * 1.8);
        p.mesh.position.x = p.baseX;
        p.mesh.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    });
  }
}
