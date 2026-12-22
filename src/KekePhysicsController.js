import * as THREE from 'three';

/**
 * Phase 5 — arcade realism (fun first): accel/brake curves, weight transfer,
 * speed-sensitive steering, soft surface grip. Not full suspension sim.
 */
export class KekePhysicsController {
  constructor(group) {
    this.group = group;
    this.velocity = 0;
    this.currentSpeed = 0;
    this.maxSpeed = 34;
    this.accelForce = 26;
    this.brakingForce = 48;
    this.coastFriction = 9;
    this.reverseMax = 6.5;
    this.steerInput = 0;
    this.throttleInput = 0;
    this.lateral = 0;
    this.lean = 0;
    this.pitch = 0;
    this.engineRPM = 0;
    this.roadLimit = 8.5;
    /** 0..1 grip (wet/dust can lower later) */
    this.surfaceGrip = 1;
    this._hitCooldown = 0;
  }

  setInput(throttle, steer) {
    this.throttleInput = THREE.MathUtils.clamp(Number(throttle) || 0, -1, 1);
    // UI left (-1) → vehicle left after this negate (keep consistent with playtests)
    this.steerInput = -THREE.MathUtils.clamp(Number(steer) || 0, -1, 1);
  }

  /** Call from collision system: cut speed, brief unstable grip */
  applyHit(keepFactor = 0.45) {
    if (this.velocity > 0) this.velocity *= THREE.MathUtils.clamp(keepFactor, 0.15, 0.85);
    else this.velocity = 0;
    this.lateral *= 0.35;
    this._hitDamp = 0.45;
  }

  update(dt) {
    dt = Math.min(Math.max(dt || 0, 0), 0.05);
    const throttle = this.throttleInput || 0;
    const top = Math.max(26, this.maxSpeed || 34);
    const grip = THREE.MathUtils.clamp(this.surfaceGrip, 0.35, 1) * (this._hitDamp > 0 ? 0.7 : 1);

    if (this._hitDamp > 0) this._hitDamp = Math.max(0, this._hitDamp - dt);

    // --- Longitudinal (arcade curves) ---
    if (throttle > 0.05) {
      // Exit reverse quickly
      if (this.velocity < 0) this.velocity += 38 * dt;
      const ratio = THREE.MathUtils.clamp(Math.max(0, this.velocity) / top, 0, 1);
      // Stronger pull at low speed, falls off near top (weight feel)
      const curve = (1 - ratio * ratio * 0.85) * grip;
      this.velocity += this.accelForce * curve * throttle * dt;
      if (this.velocity > top) this.velocity = top;
    } else if (throttle < -0.05) {
      if (this.velocity > 0.12) {
        // Brake: stronger at speed, progressive
        const brakeCurve = 0.65 + 0.35 * THREE.MathUtils.clamp(this.velocity / top, 0, 1);
        this.velocity -= this.brakingForce * brakeCurve * Math.abs(throttle) * grip * dt;
        if (this.velocity < 0) this.velocity = 0;
      } else {
        const rev = this.reverseMax * Math.abs(throttle) * grip;
        this.velocity -= 15 * dt;
        if (this.velocity < -rev) this.velocity = -rev;
      }
    } else {
      const coast = this.coastFriction * (0.85 + 0.15 * grip);
      if (this.velocity > 0) this.velocity = Math.max(0, this.velocity - coast * dt);
      else if (this.velocity < 0) this.velocity = Math.min(0, this.velocity + coast * 1.35 * dt);
    }

    if (Math.abs(this.velocity) < 0.04) this.velocity = 0;
    this.currentSpeed = Math.abs(this.velocity);

    // --- Lateral: speed-sensitive, less twitchy at high speed ---
    const speedFactor = THREE.MathUtils.clamp(this.currentSpeed / 10, 0.18, 1);
    // High speed → slightly less lateral authority (stability)
    const highSpeedCut = 1 - THREE.MathUtils.clamp((this.currentSpeed - 18) / 40, 0, 0.35);
    const latMax = 11 * speedFactor * highSpeedCut * grip;

    if (Math.abs(this.steerInput) < 0.04) {
      this.lateral *= 0.52;
      if (Math.abs(this.lateral) < 0.08) this.lateral = 0;
    } else {
      const targetLat = this.steerInput * latMax;
      const steerRate = 9 * grip;
      this.lateral += (targetLat - this.lateral) * Math.min(1, steerRate * dt);
    }

    this.group.position.x += this.lateral * dt;
    this.group.position.z += this.velocity * dt;

    // Lean into turn
    const targetLean = this.steerInput * 0.08 * Math.min(1, this.currentSpeed / 11);
    this.lean += (targetLean - this.lean) * Math.min(1, 6.5 * dt);
    if (Math.abs(this.lean) < 0.0015) this.lean = 0;

    // Weight transfer pitch: nose up on accel, dive on brake
    let targetPitch = 0;
    if (throttle > 0.1 && this.velocity >= 0) targetPitch = -0.028 * throttle;
    else if (throttle < -0.1 && this.velocity > 0.5) targetPitch = 0.04 * Math.abs(throttle);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, 5 * dt);

    this.group.rotation.z = this.lean;
    this.group.rotation.x = this.pitch;
    this.group.rotation.y = 0;

    if (this.group.position.x > this.roadLimit) {
      this.group.position.x = this.roadLimit;
      this.lateral = Math.min(0, this.lateral);
    } else if (this.group.position.x < -this.roadLimit) {
      this.group.position.x = -this.roadLimit;
      this.lateral = Math.max(0, this.lateral);
    }

    this.engineRPM = THREE.MathUtils.clamp(this.currentSpeed / top, 0, 1);
  }
}
