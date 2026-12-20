import * as THREE from 'three';

/**
 * Phase 3 — clearer Kano daylight + readable night, low light count on mobile
 */
export function setupKanoAtmosphere(scene, renderer) {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;

  scene.background = new THREE.Color(0x56b4e8);
  scene.fog = new THREE.Fog(0x9fd4f5, mobile ? 85 : 130, mobile ? 220 : 360);

  const sun = new THREE.DirectionalLight(0xfff4e0, mobile ? 2.6 : 3.4);
  sun.position.set(45, 70, 25);
  sun.name = 'sunLight';
  if (!mobile) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 160;
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.bias = -0.00035;
  } else {
    sun.castShadow = false;
  }
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xd8eefc, 0x8b6914, mobile ? 1.15 : 1.35);
  hemi.name = 'hemiLight';
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0xfff0dd, mobile ? 0.55 : 0.65);
  ambient.name = 'ambientLight';
  scene.add(ambient);

  const fill = new THREE.DirectionalLight(0xffe0b0, mobile ? 0.45 : 0.7);
  fill.position.set(-35, 25, -15);
  fill.name = 'fillLight';
  scene.add(fill);

  // Fewer night lights on mobile
  const nNight = mobile ? 2 : 4;
  for (let i = 0; i < nNight; i++) {
    const nl = new THREE.PointLight(0xffb74d, 0, mobile ? 22 : 30, 2);
    nl.position.set(i % 2 === 0 ? -11 : 11, 4.0, 40 + i * 55);
    nl.name = 'nightMarketLight';
    scene.add(nl);
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = mobile ? 1.2 : 1.28;
  renderer.shadowMap.enabled = !mobile;
  if (!mobile) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
}

export function updateAtmosphereByTime(scene, renderer, timeInMinutes, roadSystem = null) {
  const sun = scene.getObjectByName('sunLight');
  const hemi = scene.getObjectByName('hemiLight');
  const ambient = scene.getObjectByName('ambientLight');
  const fill = scene.getObjectByName('fillLight');
  if (!sun) return;

  const t = timeInMinutes / 1440;
  const angle = (t - 0.25) * Math.PI * 2;
  sun.position.x = Math.cos(angle) * 80;
  sun.position.y = Math.max(8, Math.sin(angle) * 75);
  sun.position.z = 28;

  const h = Math.max(0, Math.sin(angle));
  const night = h < 0.12;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;

  if (night) {
    sun.intensity = 0.15;
    if (hemi) hemi.intensity = 0.4;
    if (ambient) ambient.intensity = 0.35;
    if (fill) fill.intensity = 0.2;
    scene.background.set(0x0e1620);
    if (scene.fog) {
      scene.fog.color.set(0x0e1620);
      scene.fog.near = mobile ? 45 : 60;
      scene.fog.far = mobile ? 140 : 190;
    }
    renderer.toneMappingExposure = 1.15;
  } else {
    sun.intensity = 2.0 + h * 1.5;
    if (hemi) hemi.intensity = 1.0 + h * 0.4;
    if (ambient) ambient.intensity = 0.5 + h * 0.25;
    if (fill) fill.intensity = 0.5 + h * 0.25;
    let sky = 0x56b4e8;
    if (h < 0.22) sky = 0xf0a56a;
    else if (h < 0.4) sky = 0x7ec8f0;
    else sky = 0x4eb0ea;
    scene.background.set(sky);
    if (scene.fog) {
      scene.fog.color.set(sky);
      scene.fog.near = mobile ? 85 : 130;
      scene.fog.far = mobile ? 230 : 360;
    }
    renderer.toneMappingExposure = 1.15 + h * 0.18;
  }

  if (roadSystem?.setNightMode) roadSystem.setNightMode(night);
  scene.traverse((o) => {
    if (o.name === 'nightMarketLight' && o.isLight) o.intensity = night ? (mobile ? 2.0 : 2.8) : 0;
  });
}

export function setPrayerAmbient(scene, active) {
  const ambient = scene.getObjectByName('ambientLight');
  if (ambient) ambient.intensity = active ? 0.35 : ambient.intensity;
}
