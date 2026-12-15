export class AudioManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled: boolean = true;

  private footstepBuffers: AudioBuffer[] = [];
  private jumpBuffer: AudioBuffer | null = null;
  private landBuffer: AudioBuffer | null = null;
  private slideBuffer: AudioBuffer | null = null;
  private windBuffer: AudioBuffer | null = null;
  private checkpointBuffer: AudioBuffer | null = null;
  private finishBuffer: AudioBuffer | null = null;

  private lastFootstepTime: number = 0;
  private footstepInterval: number = 0.35;
  private isSprinting: boolean = false;
  private wasGrounded: boolean = true;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;

  public async initialize(): Promise<void> {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.audioContext.destination);

      await this.generateSounds();
      
      // Resume context on user interaction
      document.addEventListener('click', () => this.resumeContext(), { once: true });
      document.addEventListener('keydown', () => this.resumeContext(), { once: true });
    } catch (e) {
      console.warn('Audio initialization failed:', e);
      this.enabled = false;
    }
  }

  private async resumeContext(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  private async generateSounds(): Promise<void> {
    if (!this.audioContext) return;

    // Generate footstep sounds
    this.footstepBuffers = [
      this.generateFootstep(120, 0.08, 'sine'),
      this.generateFootstep(100, 0.1, 'triangle'),
      this.generateFootstep(140, 0.06, 'square')
    ];

    // Jump sound
    this.jumpBuffer = this.generateTone(200, 0.15, 'sine', 0.3);
    
    // Landing sound
    this.landBuffer = this.generateNoise(0.12, 200, 0.4);
    
    // Slide sound
    this.slideBuffer = this.generateNoise(0.3, 150, 0.25);
    
    // Wind sound (looping)
    this.windBuffer = this.generateWind(2.0);
    
    // Checkpoint sound
    this.checkpointBuffer = this.generateMelody([
      { freq: 523.25, dur: 0.1 }, // C5
      { freq: 659.25, dur: 0.1 }, // E5
      { freq: 783.99, dur: 0.15 }, // G5
      { freq: 1046.5, dur: 0.2 }  // C6
    ]);
    
    // Finish sound
    this.finishBuffer = this.generateMelody([
      { freq: 523.25, dur: 0.1 },  // C5
      { freq: 659.25, dur: 0.1 },  // E5
      { freq: 783.99, dur: 0.1 },  // G5
      { freq: 1046.5, dur: 0.1 },  // C6
      { freq: 1318.5, dur: 0.15 }, // E6
      { freq: 1567.98, dur: 0.3 }  // G6
    ]);
  }

  private generateFootstep(baseFreq: number, duration: number, type: OscillatorType): AudioBuffer {
    const sampleRate = this.audioContext!.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.audioContext!.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = t / duration;
      const envelope = Math.exp(-progress * 15);
      const freq = baseFreq * (1 - progress * 0.3);
      const phase = freq * t * 2 * Math.PI;
      
      let sample = 0;
      if (type === 'sine') {
        sample = Math.sin(phase);
      } else if (type === 'triangle') {
        sample = 2 * Math.abs(2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5))) - 1;
      } else if (type === 'square') {
        sample = Math.sin(phase) > 0 ? 1 : -1;
      }
      
      // Add some noise for texture
      sample += (Math.random() - 0.5) * 0.3 * envelope;
      
      data[i] = sample * envelope * 0.3;
    }

    return buffer;
  }

  private generateTone(freq: number, duration: number, type: OscillatorType, gain: number): AudioBuffer {
    const sampleRate = this.audioContext!.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.audioContext!.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = t / duration;
      const envelope = Math.exp(-progress * 8);
      const phase = freq * t * 2 * Math.PI;
      
      let sample = 0;
      if (type === 'sine') {
        sample = Math.sin(phase);
      } else if (type === 'triangle') {
        sample = 2 * Math.abs(2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5))) - 1;
      }
      
      data[i] = sample * envelope * gain;
    }

    return buffer;
  }

  private generateNoise(duration: number, cutoffFreq: number, gain: number): AudioBuffer {
    const sampleRate = this.audioContext!.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.audioContext!.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Simple low-pass filtered noise
    let lastOut = 0;
    const RC = 1 / (cutoffFreq * 2 * Math.PI);
    const dt = 1 / sampleRate;
    const alpha = dt / (RC + dt);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = t / duration;
      const envelope = Math.exp(-progress * 10);
      
      const noise = (Math.random() - 0.5) * 2;
      lastOut = lastOut + alpha * (noise - lastOut);
      
      data[i] = lastOut * envelope * gain;
    }

    return buffer;
  }

  private generateWind(duration: number): AudioBuffer {
    const sampleRate = this.audioContext!.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.audioContext!.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Multiple octaves of noise for wind
    let lastOut1 = 0, lastOut2 = 0, lastOut3 = 0;
    const dt = 1 / sampleRate;
    const alpha1 = dt / (1 / (200 * 2 * Math.PI) + dt);
    const alpha2 = dt / (1 / (500 * 2 * Math.PI) + dt);
    const alpha3 = dt / (1 / (1000 * 2 * Math.PI) + dt);

    for (let i = 0; i < length; i++) {
      const n1 = (Math.random() - 0.5) * 2;
      const n2 = (Math.random() - 0.5) * 2;
      const n3 = (Math.random() - 0.5) * 2;
      
      lastOut1 = lastOut1 + alpha1 * (n1 - lastOut1);
      lastOut2 = lastOut2 + alpha2 * (n2 - lastOut2);
      lastOut3 = lastOut3 + alpha3 * (n3 - lastOut3);
      
      data[i] = (lastOut1 * 0.5 + lastOut2 * 0.3 + lastOut3 * 0.2) * 0.15;
    }

    return buffer;
  }

  private generateMelody(notes: Array<{ freq: number; dur: number }>): AudioBuffer {
    const sampleRate = this.audioContext!.sampleRate;
    const totalDuration = notes.reduce((sum, n) => sum + n.dur, 0);
    const length = Math.floor(sampleRate * totalDuration);
    const buffer = this.audioContext!.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let sampleIndex = 0;
    for (const note of notes) {
      const noteLength = Math.floor(sampleRate * note.dur);
      for (let i = 0; i < noteLength; i++) {
        if (sampleIndex >= length) break;
        const t = i / sampleRate;
        const progress = t / note.dur;
        const envelope = Math.exp(-progress * 5);
        const phase = note.freq * t * 2 * Math.PI;
        data[sampleIndex] = Math.sin(phase) * envelope * 0.3;
        sampleIndex++;
      }
    }

    return buffer;
  }

  public update(dt: number, velocity: { x: number; y: number; z: number }): void {
    if (!this.enabled || !this.audioContext) return;

    const speed = Math.hypot(velocity.x, velocity.z);
    const isGrounded = Math.abs(velocity.y) < 0.5 && speed > 0.5;

    // Footsteps
    if (isGrounded && speed > 1) {
      this.footstepInterval = speed > 8 ? 0.25 : 0.35;
      const now = performance.now() / 1000;
      if (now - this.lastFootstepTime > this.footstepInterval) {
        this.playFootstep(speed);
        this.lastFootstepTime = now;
      }
    }

    // Wind when sprinting fast
    const isFast = speed > 9;
    if (isFast && !this.isSprinting) {
      this.startWind();
      this.isSprinting = true;
    } else if (!isFast && this.isSprinting) {
      this.stopWind();
      this.isSprinting = false;
    }

    if (this.windGain) {
      const targetGain = THREE.MathUtils.clamp((speed - 9) / 4, 0, 0.3);
      this.windGain.gain.linearRampToValueAtTime(targetGain, this.audioContext.currentTime + 0.1);
    }

    this.wasGrounded = isGrounded;
  }

  private playFootstep(speed: number): void {
    if (!this.audioContext || this.footstepBuffers.length === 0) return;

    const source = this.audioContext.createBufferSource();
    const buffer = this.footstepBuffers[Math.floor(Math.random() * this.footstepBuffers.length)];
    source.buffer = buffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = speed > 8 ? 0.5 : 0.35;
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  public playJump(): void {
    if (!this.enabled || !this.audioContext || !this.jumpBuffer) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = this.jumpBuffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = 0.4;
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  public playLand(impact: number): void {
    if (!this.enabled || !this.audioContext || !this.landBuffer) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = this.landBuffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = THREE.MathUtils.clamp(impact / 20, 0.2, 0.6);
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  public playSlide(): void {
    if (!this.enabled || !this.audioContext || !this.slideBuffer) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = this.slideBuffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = 0.35;
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  private startWind(): void {
    if (!this.audioContext || !this.windBuffer) return;
    
    this.windSource = this.audioContext.createBufferSource();
    this.windSource.buffer = this.windBuffer;
    this.windSource.loop = true;
    
    this.windGain = this.audioContext.createGain();
    this.windGain.gain.value = 0;
    
    this.windSource.connect(this.windGain);
    this.windGain.connect(this.masterGain!);
    this.windSource.start();
  }

  private stopWind(): void {
    if (this.windSource) {
      this.windSource.stop();
      this.windSource = null;
      this.windGain = null;
    }
  }

  public playCheckpoint(): void {
    if (!this.enabled || !this.audioContext || !this.checkpointBuffer) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = this.checkpointBuffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = 0.5;
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  public playFinish(): void {
    if (!this.enabled || !this.audioContext || !this.finishBuffer) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = this.finishBuffer;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = 0.6;
    
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start();
  }

  public setVolume(volume: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = THREE.MathUtils.clamp(volume, 0, 1);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.windSource) {
      this.stopWind();
    }
  }

  public dispose(): void {
    this.stopWind();
    if (this.audioContext) {
      this.audioContext.close();
    }
  }
}

// Need to import THREE for MathUtils
import * as THREE from 'three';