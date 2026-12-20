# Phase 2 Performance

## Budgets (`PerformanceBudget.js`)
| Mode | Mobile traffic | Mobile peds | DPR cap |
|------|----------------|-------------|---------|
| fast | 3 | 3 | 1.0 |
| balanced | 4 | 4 | 1.35 |
| high | 6 | 6 | 1.75 |

## Changes
- Central budgets applied from Graphics select
- Default mobile traffic 4 (was 9)
- Traffic spawn loop respects maxVehicles
- Frustum culling forced on traffic meshes
- FPS probe → `window.__kanoFps`

## Measure after deploy
```js
// console while driving
setInterval(() => console.log('FPS', window.__kanoFps, 'budget', window.__kanoBudget), 2000)
```

## Not done (needs larger pass)
- GPU instancing for identical traffic
- True occlusion culling
- Draco/meshopt GLB pipeline
- Code-split menu vs game chunks
