import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Bulletproof local GLB loader — always tries origin-absolute URLs.
 */
export class AssetManager {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.cache = new Map();
    this.loading = new Map();
    this.allowNetwork = true;
    this.lastErrors = [];
  }

  enableNetwork() {
    this.allowNetwork = true;
  }

  _abs(path) {
    if (!path) return path;
    if (/^https?:\/\//i.test(path)) return path;
    try {
      const base = (typeof location !== 'undefined' && location.origin) ? location.origin : '';
      if (path.startsWith('/')) return base + path;
      return base + '/' + path.replace(/^\.\//, '');
    } catch (e) {
      return path;
    }
  }

  _candidates(path) {
    const file = (path || '').split('/').pop() || '';
    const names = [file];
    try {
      if (file.includes('%20')) names.push(decodeURIComponent(file));
      if (file.includes(' ')) names.push(encodeURIComponent(file));
    } catch (e) {}
    const folders = [
      '/assets/models/',
      '/assets/models/vehicles/',
      '/assets/models/characters/',
      '/assets/models/world/',
      '/assets/models/environment/',
      '/assets/models/landmarks/',
      'assets/models/',
      './assets/models/'
    ];
    const list = [path, this._abs(path)];
    for (const n of names) {
      for (const f of folders) {
        list.push(f + n);
        list.push(this._abs(f + n));
      }
    }
    return [...new Set(list.filter(Boolean))];
  }

  async loadGLB(path, options = {}) {
    const candidates = this._candidates(path);
    for (const p of candidates) {
      const mesh = await this._loadOne(p, options);
      if (mesh) {
        console.log('[GLB] loaded', p);
        return mesh;
      }
    }
    console.warn('[GLB] ALL FAILED for', path, 'tried', candidates.length);
    this.lastErrors.push(path);
    return null;
  }

  async _loadOne(path, options = {}) {
    const key = path;
    if (this.cache.has(key)) {
      try {
        const clone = this.cache.get(key).clone(true);
        this._applyOptions(clone, options);
        return clone;
      } catch (e) {
        return null;
      }
    }
    if (this.loading.has(key)) {
      await this.loading.get(key);
      if (this.cache.has(key)) {
        try {
          const clone = this.cache.get(key).clone(true);
          this._applyOptions(clone, options);
          return clone;
        } catch (e) {
          return null;
        }
      }
      return null;
    }

    const job = new Promise((resolve) => {
      const ms = Math.min(options.timeoutMs || 15000, 20000);
      const timer = setTimeout(() => resolve(null), ms);
      const url = this._abs(path);

      this.gltfLoader.load(
        url,
        (gltf) => {
          clearTimeout(timer);
          try {
            const root = gltf.scene || gltf.scenes?.[0];
            if (!root) {
              resolve(null);
              return;
            }
            this._fixTextures(root);
            this.cache.set(key, root);
            this.cache.set(url, root);
            resolve(root);
          } catch (e) {
            resolve(null);
          }
        },
        undefined,
        (err) => {
          clearTimeout(timer);
          resolve(null);
        }
      );
    });

    this.loading.set(key, job);
    const root = await job;
    this.loading.delete(key);
    if (!root) return null;
    const clone = root.clone(true);
    this._applyOptions(clone, options);
    return clone;
  }

  _fixTextures(root) {
    root.traverse((n) => {
      if (!n.isMesh || !n.material) return;
      const mats = Array.isArray(n.material) ? n.material : [n.material];
      mats.forEach((m) => {
        if (!m) return;
        ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap'].forEach((k) => {
          if (m[k]) {
            try {
              m[k].colorSpace =
                k === 'map' || k === 'emissiveMap' ? THREE.SRGBColorSpace : m[k].colorSpace;
              m[k].anisotropy = 4;
              m[k].needsUpdate = true;
            } catch (e) {}
          }
        });
        m.needsUpdate = true;
      });
    });
  }

  _applyOptions(root, options = {}) {
    if (!root) return;
    const scale = options.scale ?? 1;
    if (scale !== 1) root.scale.setScalar(scale);
    root.traverse((n) => {
      if (!n.isMesh) return;
      n.castShadow = !!options.castShadow;
      n.receiveShadow = options.receiveShadow !== false;
      n.frustumCulled = true;
    });
  }
}
