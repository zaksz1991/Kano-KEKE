/**
 * Complete local GLB inventory under public/assets/models
 * Only paths that exist in the project (plus optional GitHub vehicle names).
 */
export const ASSET_MANIFEST = {
  player: {
    keke: '/assets/models/keke.glb'
  },
  traffic: [
    { path: '/assets/models/keke.glb', kind: 'keke' },
    { path: '/assets/models/okada.glb', kind: 'okada' },
    { path: '/assets/models/traffic_vehicle.glb', kind: 'car' },
    { path: '/assets/models/Mitsubishi_L200.glb', kind: 'car' },
    // Optional if user uploaded more on GitHub
    { path: '/assets/models/Car.glb', kind: 'car' },
    { path: '/assets/models/Taxi.glb', kind: 'car' },
    { path: '/assets/models/SUV.glb', kind: 'car' },
    { path: '/assets/models/police_car.glb', kind: 'car' },
    { path: '/assets/models/car_2.glb', kind: 'car' },
    { path: '/assets/models/sports_car.glb', kind: 'car' },
    { path: '/assets/models/sports_car2.glb', kind: 'car' },
    { path: '/assets/models/vehicles/keke.glb', kind: 'keke' },
    { path: '/assets/models/vehicles/okada.glb', kind: 'okada' },
    { path: '/assets/models/vehicles/Car.glb', kind: 'car' },
    { path: '/assets/models/vehicles/Mitsubishi_L200.glb', kind: 'car' }
  ],
  characters: {
    pedestrian: '/assets/models/pedestrian.glb',
    womenHijab: '/assets/models/women_in_hijab.glb'
  },
  environment: {
    roadTile: '/assets/models/environment/road_tile.glb'
  },
  landmarks: [
    {
      path: '/assets/models/landmarks/palace_gate.glb',
      name: "Gidan Rumfa – Emir's Palace Gate",
      z: 160,
      x: -13,
      scale: 1
    },
    {
      path: '/assets/models/landmarks/dye_pits.glb',
      name: 'Kofar Mata Dye Pits',
      z: 400,
      x: 13,
      scale: 1
    },
    {
      path: '/assets/models/landmarks/city_walls.glb',
      name: 'Ancient Kano City Walls',
      z: 640,
      x: -15,
      scale: 1
    },
    {
      path: '/assets/models/landmarks/wheels.glb',
      name: 'Kurmi Market Wheels',
      z: 900,
      x: 12,
      scale: 1
    }
  ],
  flyovers: [
    { path: '/assets/models/kano_urban_flyover.glb', name: 'Kano Urban Flyover' },
    { path: '/assets/models/kai_tak_flyovers.glb', name: 'Kai Tak style (heavy)' }
  ],
  kenney: [
    '/assets/models/roads/kenney/construction-barrier.glb',
    '/assets/models/roads/kenney/construction-cone.glb',
    '/assets/models/roads/kenney/dumpster.glb',
    '/assets/models/roads/kenney/electricity-pole.glb',
    '/assets/models/roads/kenney/light-curved.glb',
    '/assets/models/roads/kenney/light-square.glb',
    '/assets/models/roads/kenney/road-sign-object-stop.glb',
    '/assets/models/roads/kenney/road-straight.glb',
    '/assets/models/roads/kenney/road-crossing.glb'
  ],
  audio: {
    engine: '/assets/models/audio/engine.mp3',
    horn: '/assets/models/audio/horn.mp3'
  }
};
