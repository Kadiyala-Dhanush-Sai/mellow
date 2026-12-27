/**
 * Original procedural Web Audio API soundscape engine for Mellow.
 *
 * Licensing & attribution: 100% procedurally generated in the browser via standard
 * Web Audio API nodes — zero copyrighted samples, zero external downloads, zero tracking.
 *
 * Safety:
 * - Only initializes/resumes AudioContext on explicit user interaction.
 * - Uses gentle fade-in/out ramps to avoid startling clicks or pops.
 * - Cleans up all oscillators, buffers, timers, and AudioContext on stop/dispose.
 */

export type AmbientLayerId = 'rain' | 'ocean' | 'forest' | 'instrumental' | 'white_noise';

interface ActiveLayer {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

function createNoiseBuffer(
  ctx: AudioContext,
  durationSeconds = 3,
  kind: 'white' | 'pink' | 'brown' = 'pink',
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let lastOut = 0;

  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (kind === 'white') {
      data[i] = white * 0.18;
    } else if (kind === 'pink') {
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.45;
    } else {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 1.4;
    }
  }
  return buffer;
}

export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private layers = new Map<AmbientLayerId, ActiveLayer>();
  private masterVolume = 0.6;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume * 0.65;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(this.masterVolume * 0.65, now + 0.12);
    }
  }

  startLayer(id: AmbientLayerId, volume = 0.5): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (this.layers.has(id)) {
      this.setLayerVolume(id, volume);
      return true;
    }

    const layerGain = ctx.createGain();
    const target = Math.max(0, Math.min(1, volume));
    const now = ctx.currentTime;
    layerGain.gain.setValueAtTime(0.0001, now);
    layerGain.gain.linearRampToValueAtTime(target, now + 0.65);
    layerGain.connect(this.masterGain);

    const sources: AudioScheduledSourceNode[] = [];
    const nodes: AudioNode[] = [layerGain];

    if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 3, 'pink');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.45;
      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      sources.push(src);
      nodes.push(filter);
    } else if (id === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 4, 'brown');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      lfo.start();
      sources.push(src, lfo);
      nodes.push(filter, lfoGain);
    } else if (id === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 4, 'pink');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 780;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      lfo.start();
      sources.push(src, lfo);
      nodes.push(filter, lfoGain);
    } else if (id === 'instrumental') {
      // Soft warm Cmaj7-like drone pad
      const freqs = [130.81, 196.0, 246.94, 293.66];
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 520;
      padFilter.connect(layerGain);
      nodes.push(padFilter);
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = 0.08;
        osc.connect(g);
        g.connect(padFilter);
        osc.start();
        sources.push(osc);
        nodes.push(g);
      });
    } else {
      // Soft white noise (smoothed via lowpass so it is never harsh)
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 3, 'white');
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      src.connect(filter);
      filter.connect(layerGain);
      src.start();
      sources.push(src);
      nodes.push(filter);
    }

    this.layers.set(id, { gain: layerGain, sources, nodes });
    return true;
  }

  setLayerVolume(id: AmbientLayerId, volume: number): void {
    const layer = this.layers.get(id);
    if (!layer || !this.ctx) return;
    const now = this.ctx.currentTime;
    layer.gain.gain.cancelScheduledValues(now);
    layer.gain.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, volume)), now + 0.15);
  }

  stopLayer(id: AmbientLayerId): void {
    const layer = this.layers.get(id);
    if (!layer) return;
    this.layers.delete(id);
    if (this.ctx) {
      const now = this.ctx.currentTime;
      layer.gain.gain.cancelScheduledValues(now);
      layer.gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        layer.sources.forEach((s) => {
          try {
            s.stop();
          } catch {
            // Already stopped
          }
        });
        layer.nodes.forEach((n) => {
          try {
            n.disconnect();
          } catch {
            // Already disconnected
          }
        });
      }, 420);
    }
  }

  stopAll(): void {
    for (const id of Array.from(this.layers.keys())) {
      this.stopLayer(id);
    }
  }

  playGentleChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  dispose(): void {
    this.layers.forEach((layer) => {
      layer.sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          // ignore
        }
      });
      layer.nodes.forEach((n) => {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      });
    });
    this.layers.clear();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
