/**
 * Mobile controls – hold flags polled every frame (most reliable on Android)
 */
export function setupMobileControls(inputState, onHorn, onRadio) {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmall = typeof window !== 'undefined' && window.innerWidth < 1024;
  if (!isTouch && !isSmall) return;
  if (document.getElementById('mobile-controls-overlay')) return;

  const touchUI = document.createElement('div');
  touchUI.id = 'mobile-controls-overlay';
  touchUI.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:80;display:none;';
  touchUI.innerHTML = `
    <button type="button" id="touch-throttle" aria-label="Accelerate" style="position:absolute;bottom:28px;right:18px;width:110px;height:110px;border-radius:50%;border:3px solid #ffcc00;background:rgba(255,200,0,0.85);color:#000;font-weight:900;font-size:15px;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;">ACCEL</button>
    <button type="button" id="touch-brake" aria-label="Brake or reverse" style="position:absolute;bottom:28px;left:18px;width:100px;height:100px;border-radius:50%;border:3px solid #ff5252;background:rgba(220,40,40,0.85);color:#fff;font-weight:900;font-size:14px;pointer-events:auto;touch-action:none;user-select:none;">BRAKE</button>
    <button type="button" id="touch-left" aria-label="Steer left" style="position:absolute;bottom:145px;left:18px;width:88px;height:88px;border-radius:50%;border:3px solid #fff;background:rgba(30,30,30,0.8);color:#fff;font-size:28px;pointer-events:auto;touch-action:none;user-select:none;">◀</button>
    <button type="button" id="touch-right" aria-label="Steer right" style="position:absolute;bottom:145px;left:118px;width:88px;height:88px;border-radius:50%;border:3px solid #fff;background:rgba(30,30,30,0.8);color:#fff;font-size:28px;pointer-events:auto;touch-action:none;user-select:none;">▶</button>
    <button type="button" id="touch-horn" aria-label="Horn" style="position:absolute;bottom:145px;right:18px;width:72px;height:72px;border-radius:50%;border:2px solid #00bcd4;background:rgba(0,150,180,0.85);color:#fff;font-weight:900;font-size:12px;pointer-events:auto;touch-action:none;user-select:none;">HORN</button>
    <button type="button" id="touch-cam" aria-label="Change camera" style="position:absolute;top:12px;left:76px;width:56px;height:40px;border-radius:10px;border:2px solid #80deea;background:rgba(0,40,50,0.55);color:#80deea;font-weight:900;font-size:11px;pointer-events:auto;touch-action:none;user-select:none;z-index:90;">CAM</button>
    <button type="button" id="touch-end" aria-label="End shift" style="position:absolute;top:12px;left:12px;width:56px;height:40px;border-radius:10px;border:2px solid #ff5252;background:rgba(80,0,0,0.55);color:#ff8a80;font-weight:900;font-size:11px;pointer-events:auto;touch-action:none;user-select:none;z-index:90;">END</button>
    <button type="button" id="touch-pause" aria-label="Pause" style="position:absolute;top:12px;right:12px;width:56px;height:40px;border-radius:10px;border:2px solid #fff;background:rgba(0,0,0,0.55);color:#fff;font-weight:900;font-size:12px;pointer-events:auto;touch-action:none;user-select:none;z-index:90;">II</button>
  `;
  document.body.appendChild(touchUI);

  // Persistent hold flags (survive pointer quirks)
  const hold = { accel: false, brake: false, left: false, right: false, horn: false };
  let wasHorn = false;

  const bind = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => {
      e.preventDefault();
      e.stopPropagation();
      hold[key] = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      sync();
    };
    const off = (e) => {
      hold[key] = false;
      try { el.releasePointerCapture?.(e.pointerId); } catch (err) {}
      sync();
    };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('lostpointercapture', off);
  };

  const sync = () => {
    if (hold.accel) inputState.throttle = 1;
    else if (hold.brake) inputState.throttle = -1;
    else inputState.throttle = 0;

    if (hold.left && !hold.right) inputState.steering = -1;
    else if (hold.right && !hold.left) inputState.steering = 1;
    else inputState.steering = 0;

    inputState.horn = hold.horn;
    if (hold.horn && !wasHorn && onHorn) onHorn();
    wasHorn = hold.horn;
  };

  // Re-sync every frame from hold flags (fixes lost pointerup / stuck zero)
  const poll = () => {
    sync();
    requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);

  bind('touch-throttle', 'accel');
  bind('touch-brake', 'brake');
  bind('touch-left', 'left');
  bind('touch-right', 'right');
  bind('touch-horn', 'horn');

  document.getElementById('touch-radio')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (onRadio) onRadio();
  });
  document.getElementById('touch-pause')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (typeof window.__kanoTogglePause === 'function') window.__kanoTogglePause();
  });
  document.getElementById('touch-end')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (typeof window.__kanoEndShift === 'function') window.__kanoEndShift();
  });
  document.getElementById('touch-cam')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (typeof window.__kanoCycleCam === 'function') window.__kanoCycleCam();
  });

  // Expose for debug
  window.__kanoHold = hold;
  window.__kanoInput = inputState;
}
