import * as THREE from 'three';

/** Lighting tuned for mobile-first performance */
export function setupKanoAtmosphere(scene, renderer) {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 900;

  scene.background = new THREE.Color(0x4aa3e0);
  scene.fog = new THREE.Fog(0x8ec8f0, mobile ? 70 : 110, mobile ? 200 : 320);

  const sun = new THREE.DirectionalLight(0xfff6e0, mobile ? 3.2 : 4.2);
  sun.position.set(50, 80, 30);
  sun.name = 'sunLight';
  if (!mobile) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 180;
    sun.shadow.camera.left = -50;
    sun.shadow.camera.right = 50;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -50;
    sun.shadow.bias = -0.0004;
  } else {
    sun.castShadow = false;
  }
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0xffe8c0, 0x6b5344, mobile ? 1.85 : 2.2);
  hemi.name = 'hemiLight';
  scene.add(hemi);

  const ambient = new THREE.AmbientLight(0xffe8cc, mobile ? 0.9 : 1.0);
  ambient.name = 'ambientLight';
  scene.add(ambient);

  // Night fill lights (kept light count low for mobile)
  if (true) {
    const fill = new THREE.DirectionalLight(0xffd9a0, 1.0);
    fill.position.set(-40, 30, -20);
    fill.name = 'fillLight';
    scene.add(fill);
    for (let i = 0; i < 4; i++) {
      const nl = new THREE.PointLight(0xffb74d, 0, 30, 2);
      nl.position.set((i % 2 === 0 ? -11 : 11), 4.0, 30 + i * 50);
      nl.name = 'nightMarketLight';
      scene.add(nl);
    }
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = mobile ? 1.35 : 1.5;
  renderer.shadowMap.enabled = !mobile;
  if (!mobile) renderer.shadowMap.type = THREE.PCFShadowMap; // cheaper than Soft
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
  sun.position.y = Math.max(6, Math.sin(angle) * 80);
  sun.position.z = 30;

  const h = Math.max(0, Math.sin(angle));
  const night = h < 0.12;
  const mobile = renderer.shadowMap && renderer.shadowMap.enabled === false;

  if (night) {
    sun.intensity = 0.2;
    if (hemi) hemi.intensity = 0.55;
    if (ambient) ambient.intensity = 0.5;
    if (fill) fill.intensity = 0.25;
    scene.background.set(0x121820);
    if (scene.fog) {
      scene.fog.color.set(0x121820);
      scene.fog.near = mobile ? 40 : 55;
      scene.fog.far = mobile ? 130 : 180;
    }
    renderer.toneMappingExposure = 1.25;
  } else {
    // Midday Kano: bright cyan-blue sky, readable road
    sun.intensity = 2.4 + h * 1.8;
    if (hemi) hemi.intensity = 1.5 + h * 0.55;
    if (ambient) ambient.intensity = 0.8 + h * 0.35;
    if (fill) fill.intensity = 1.0;
    let sky = 0x5dade2;
    if (h < 0.2) sky = 0xf0a060; // dawn/dusk warm
    else if (h < 0.45) sky = 0x7ec8f0; // morning
    else sky = 0x4aa3e0; // high sun
    scene.background.set(sky);
    if (scene.fog) {
      scene.fog.color.set(sky);
      scene.fog.near = mobile ? 70 : 110;
      scene.fog.far = mobile ? 200 : 320;
    }
    renderer.toneMappingExposure = 1.3 + h * 0.25;
  }

  if (roadSystem?.setNightMode) roadSystem.setNightMode(night);

  // Only toggle night lights if they exist (desktop)
  scene.traverse((o) => {
    if (o.name === 'nightMarketLight' && o.isLight) o.intensity = night ? 2.8 : 0;
  });
}

export function setPrayerAmbient(scene, active) {
  const ambient = scene.getObjectByName('ambientLight');
  if (ambient) ambient.intensity = active ? 0.45 : ambient.intensity;
}
