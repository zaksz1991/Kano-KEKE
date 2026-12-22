/**
 * Phase 4 — light procedural street ambience (no external stems required).
 * Call start() after user gesture; update(speed) while driving.
 */
export class StreetAmbience {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this.ctx = null;
    this.nodes = [];
    this.gain = null;
    this.started = false;
    this.enabled = true;
  }

  start() {
    if (this.started || !this.enabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = this.audio?.ctx || new Ctx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0.04;
      this.gain.connect(this.ctx.destination);

      // Low rumble (distant traffic)
      const rumble = this.ctx.createOscillator();
      const rGain = this.ctx.createGain();
      rumble.type = 'sawtooth';
      rumble.frequency.value = 45;
      rGain.gain.value = 0.03;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 120;
      rumble.connect(filter);
      filter.connect(rGain);
      rGain.connect(this.gain);
      rumble.start();
      this.nodes.push(rumble, rGain, filter);

      // Soft noise bed (street air)
      const bufferSize = 2 * this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const nGain = this.ctx.createGain();
      nGain.gain.value = 0.012;
      const nFilter = this.ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.value = 800;
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(this.gain);
      noise.start();
      this.nodes.push(noise, nGain, nFilter);

      this.started = true;
      console.log('[Ambience] street bed on');
    } catch (e) {
      console.warn('[Ambience]', e);
    }
  }

  update(speed = 0) {
    if (!this.started || !this.gain) return;
    const t = Math.min(1, speed / 30);
    try {
      this.gain.gain.setTargetAtTime(0.03 + t * 0.04, this.ctx.currentTime, 0.3);
    } catch (e) {}
  }

  stop() {
    try {
      this.nodes.forEach((n) => {
        try {
          n.stop?.();
        } catch (e) {}
        try {
          n.disconnect?.();
        } catch (e) {}
      });
    } catch (e) {}
    this.nodes = [];
    this.started = false;
  }
}
