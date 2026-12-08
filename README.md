# KANO KEKE — Unity 6 scripts (A+B)

## Install
1. Unity 6 · **3D URP** project
2. Copy `Scripts/` into `Assets/_Project/Scripts/`
3. Install **Input System** package (Window → Package Manager) if keyboard in `KekeController` errors — or remove the Keyboard block and use UI only

## Wire Game scene
1. Empty `Player` at (3.8, 0, 0) — child: your **keke.glb** model
2. Add `KekeController` on Player
3. Main Camera: `KekeChaseCamera`, assign Player
4. Canvas mobile buttons → `MobileDriveUI` (Accel/Brake/Left/Right pointer events)
5. Empty `RoadSystem`: `RoadLoop`, assign Player + road segment prefab(s) (length match `segmentLength`)
6. Empty `Traffic`: `TrafficSpawner`, assign Player + keke/okada/car prefabs

## Scale
Import GLBs → Model tab → scale until people ~1.7 m, keke ~2.5 m long. Fix in Editor, not only in code.

## Vertical slice done when
- Accel moves +Z, left/right match, traffic appears, road loops
