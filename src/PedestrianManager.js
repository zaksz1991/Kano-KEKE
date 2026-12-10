import * as THREE from 'three';

/**
 * Sidewalk peds — force max height ~1.55m every clone (fixes giant hijab)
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
    this.maxPeds = this.isMobile ? 5 : 10;
    this._timer = 0;
  }

  /** Fit any root so world height ≈ targetH meters */
  static fitHeight(root, targetH = 1.55, maxH = 1.7) {
    if (!root) return root;
    try {
      root.updateMatrixWorld(true);
      let box = new THREE.Box3().setFromObject(root);
      let size = new THREE.Vector3();
      box.getSize(size);
      if (size.y < 1e-4) return root;
      const s = targetH / size.y;
      root.scale.multiplyScalar(s);
      root.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(root);
      size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > maxH) {
        root.scale.multiplyScalar(maxH / size.y);
        root.updateMatrixWorld(true);
        box = new THREE.Box3().setFromObject(root);
      }
      root.position.y -= box.min.y;
    } catch (e) {}
    return root;
  }

  async init() {
    this.ready = true;
    try {
      this.assets?.enableNetwork?.();
      for (const path of ['/assets/models/pedestrian.glb', '/assets/models/characters/pedestrian.glb']) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 18000 });
        if (mesh) {
          this.template = mesh;
          PedestrianManager.fitHeight(this.template, 1.55, 1.65);
          console.log('[Peds] OK pedestrian');
          break;
        }
      }
      for (const path of ['/assets/models/women_in_hijab.glb', '/assets/models/characters/women_in_hijab.glb']) {
        const mesh = await this.assets.loadGLB(path, { scale: 1, timeoutMs: 16000 });
        if (mesh) {
          this.hijab = mesh;
          PedestrianManager.fitHeight(this.hijab, 1.5, 1.6);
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
      const n = this.isMobile ? 3 : 6;
      for (let i = 0; i < n; i++) this._spawn(true);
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
      // Fit EVERY clone (template scale can be wrong after cache clones)
      PedestrianManager.fitHeight(m, useH ? 1.5 : 1.55, 1.65);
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
    mesh.position.x = x;
    mesh.position.z = z;
    // y set by fitHeight
    mesh.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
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
      p.mesh.visible = Math.abs(p.mesh.position.z - playerZ) < 90;
      if (p.mesh.position.z < playerZ - 25 || p.mesh.position.z > playerZ + 160) {
        p.mesh.position.z = playerZ + 55 + Math.random() * 35;
        p.side = Math.random() > 0.5 ? 1 : -1;
        p.baseX = p.side * (9.0 + Math.random() * 1.4);
        p.mesh.position.x = p.baseX;
        p.mesh.rotation.y = p.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    });
  }
}
