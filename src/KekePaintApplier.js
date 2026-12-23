import * as THREE from 'three';

const PAINT_COLORS = {
  paint_standard_yellow: 0xf9c400,
  paint_green: 0x2e7d32,
  paint_blue: 0x1565c0,
  paint_ruffneck_black: 0x1a1a1a,
  seasonal_sallah_wrap: 0xc62828,
  skin_chrome_trim: null // no full-body tint
};

/**
 * Tint largest meshes of keke group (cosmetic only).
 */
export function applyKekePaint(kekeGroup, paintId) {
  if (!kekeGroup) return false;
  const hex = PAINT_COLORS[paintId];
  if (hex == null) return false;
  const color = new THREE.Color(hex);
  kekeGroup.traverse((n) => {
    if (!n.isMesh || !n.material) return;
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    mats.forEach((m) => {
      if (!m || !m.color) return;
      // Skip glass-like (high transparent)
      if (m.transparent && m.opacity < 0.5) return;
      try {
        m.color.copy(color);
        m.needsUpdate = true;
      } catch (e) {}
    });
  });
  return true;
}
