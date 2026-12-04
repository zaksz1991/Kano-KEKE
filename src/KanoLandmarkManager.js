import * as THREE from 'three';
import { ASSET_MANIFEST } from './AssetManifest.js';

/**
 * Places real Kano landmark GLBs along the route.
 */
export class KanoLandmarkManager {
  constructor(scene, assetManager) {
    this.scene = scene;
    this.assets = assetManager;
    this.landmarks = [];
    this.ready = false;
  }

  async init() {
    if (!this.assets || !this.scene) return;
    this.assets.enableNetwork?.();
    const list = ASSET_MANIFEST.landmarks || [];
    for (const item of list) {
      try {
        const t0 = performance.now();
        const mesh = await this.assets.loadGLB(item.path, {
          scale: item.scale || 1,
          timeoutMs: 20000
        });
        const ms = Math.round(performance.now() - t0);
        if (!mesh) {
          console.warn('[Landmark] miss', item.path, ms + 'ms');
          continue;
        }
        // Ground + size normalize
        try {
          mesh.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(mesh);
          const size = new THREE.Vector3();
          box.getSize(size);
          const center = new THREE.Vector3();
          box.getCenter(center);
          mesh.position.x -= center.x;
          mesh.position.z -= center.z;
          mesh.position.y -= box.min.y;
          const maxDim = Math.max(size.x, size.y, size.z, 0.01);
          const target = 12;
          if (maxDim > 0.5) mesh.scale.multiplyScalar(target / maxDim);
          mesh.updateMatrixWorld(true);
          const box2 = new THREE.Box3().setFromObject(mesh);
          mesh.position.y -= box2.min.y;
        } catch (e) {}

        mesh.position.x += item.x || 0;
        mesh.position.z = item.z || 0;
        this.scene.add(mesh);
        this.landmarks.push({
          mesh,
          name: item.name,
          baseZ: item.z || 0,
          announced: false
        });
        console.log('[Landmark] OK', item.name, ms + 'ms');
      } catch (e) {
        console.warn('[Landmark]', item.path, e);
      }
    }
    this.ready = this.landmarks.length > 0;
    console.log('[Landmark] loaded', this.landmarks.length);
  }

  update(playerZ, hudCallback) {
    if (!this.ready) return;
    this.landmarks.forEach((lm) => {
      // Cycle landmarks ahead of player on infinite road
      let z = lm.baseZ;
      while (z < playerZ - 80) z += 1200;
      while (z > playerZ + 1400) z -= 1200;
      lm.mesh.position.z = z;
      lm.mesh.visible = Math.abs(z - playerZ) < 350;
      if (
        hudCallback &&
        !lm.announced &&
        z - playerZ < 80 &&
        z - playerZ > 20
      ) {
        lm.announced = true;
        hudCallback({ msg: '🏛 ' + lm.name });
        setTimeout(() => {
          lm.announced = false;
        }, 20000);
      }
    });
  }
}
