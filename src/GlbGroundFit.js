import * as THREE from 'three';

/**
 * Shared GLB sizing + feet-on-ground. Fixes buried / giant models.
 */
export function fitModel(root, opts = {}) {
  if (!root) return root;
  const targetHeight = opts.targetHeight ?? 0;
  const targetLength = opts.targetLength ?? 0;
  const maxHeight = opts.maxHeight ?? 0;

  try {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    // Don't zero scale if children already scaled — start from current then measure
    root.updateMatrixWorld(true);

    let box = new THREE.Box3().setFromObject(root);
    let size = new THREE.Vector3();
    box.getSize(size);
    if (size.y < 1e-6 && size.x < 1e-6) return root;

    let s = 1;
    if (targetHeight > 0 && size.y > 1e-6) s = targetHeight / size.y;
    else if (targetLength > 0) {
      const len = Math.max(size.x, size.z, 1e-6);
      s = targetLength / len;
    }
    s = THREE.MathUtils.clamp(s, 0.001, 50);
    root.scale.multiplyScalar(s);
    root.updateMatrixWorld(true);

    box = new THREE.Box3().setFromObject(root);
    box.getSize(size);

    if (maxHeight > 0 && size.y > maxHeight) {
      root.scale.multiplyScalar(maxHeight / size.y);
      root.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(root);
      box.getSize(size);
    }

    const center = new THREE.Vector3();
    box.getCenter(center);
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box.min.y;
    root.updateMatrixWorld(true);
  } catch (e) {
    console.warn('[GlbGroundFit]', e);
  }
  return root;
}

/** After moving object in XZ, put feet on y=0 world ground. */
export function snapToGround(object, x, z, rotY = 0) {
  if (!object) return;
  object.position.set(x, 0, z);
  object.rotation.y = rotY;
  object.updateMatrixWorld(true);
  try {
    const box = new THREE.Box3().setFromObject(object);
    object.position.y -= box.min.y;
  } catch (e) {}
}
