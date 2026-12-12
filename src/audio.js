// Small Web Audio wrapper standing in for the engine's AudioManager.
// Browsers block sound until the user clicks, so call init() from a click handler.

const SOUNDS = ['punch', 'block', 'woosh', 'ko', 'ko-birds', 'crowd'];

export class AudioManager {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.ctx = null;
    this.master = null;
    this.buffers = new Map();
    this.muted = true;
  }

  async init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.setMuted(this.muted);

    await Promise.all(SOUNDS.map(async (name) => {
      try {
        const res = await fetch(`${this.baseUrl}audio/${name}.mp3`);
        this.buffers.set(name, await this.ctx.decodeAudioData(await res.arrayBuffer()));
      } catch (err) {
        console.warn(`Couldn't load sound "${name}"`, err);
      }
    }));
  }

  play(name, volume = 1, { loop = false } = {}) {
    const buffer = this.buffers.get(name);
    if (!this.ctx || !buffer) return null;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain).connect(this.master);
    src.start();
    return src;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.8;
  }
}
