import * as THREE from 'three';

export class AudioManager {
  private audioContext: AudioContext | null = null;
  private listener: THREE.AudioListener;
  private footstepSource: THREE.Audio | null = null;
  private jumpSource: THREE.Audio | null = null;
  private landingSource: THREE.Audio | null = null;
  private slideSource: THREE.Audio | null = null;
  private windSource: THREE.Audio | null = null;
  private checkpointSource: THREE.Audio | null = null;
  private completionSource: THREE.Audio | null = null;
  
  private footstepSounds: string[] = [
    'footstep_concrete1',
    'footstep_concrete2',
    'footstep_concrete3',
    'footstep_concrete4'
  ];
  
  constructor() {
    // Create audio listener and add to camera
    this.listener = new THREE.AudioListener();
  }
  
  init(camera: THREE.Camera): void {
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);
    
    // Initialize audio context
    if (this.audioContext === null) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    // Create audio sources
    this.footstepSource = new THREE.Audio(this.listener);
    this.jumpSource = new THREE.Audio(this.listener);
    this.landingSource = new THREE.Audio(this.listener);
    this.slideSource = new THREE.Audio(this.listener);
    this.windSource = new THREE.Audio(this.listener);
    this.checkpointSource = new THREE.Audio(this.listener);
    this.completionSource = new THREE.Audio(this.listener);
    
    // Load sounds (synthesized using Web Audio API)
    this.loadAllSounds();
  }
  
  private loadAllSounds(): void {
    // Footstep sounds - use periodic patterns
    this.loadFootstepSounds();
    
    // Wind while sprinting
    this.loadWindSound();
  }
  
  private loadFootstepSounds(): void {
    // We'll synthesize footstep sounds using periodic pulses
    // No actual audio file loading needed - using oscillator-based synthesis
  }
  
  private loadWindSound(): void {
    // Wind sound - continuous white noise filtered
  }
  
  /** Play footstep sound at given surface type */
  public playFootstep(surface: 'concrete' | 'rooftop' | 'grass' | 'metal' = 'concrete'): void {
    if (!this.footstepSource) return;
    
    // Synthesize footstep using oscillator
    const now = this.audioContext?.currentTime || 0;
    
    switch (surface) {
      case 'concrete':
        this.playConcreteFootstep(now);
        break;
      case 'rooftop':
        this.playRooftopFootstep(now);
        break;
    }
  }
  
  private playConcreteFootstep(atTime: number): void {
    // Create a simple pulse-based footstep sound
    const duration = 0.15;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    oscillator.type = 'sine';
    oscillator.frequency.value = 120 + Math.random() * 40;
    oscillator.duration = duration;
    
    gainNode.gain.value = 0.1;
    gainNode.gain.setTargetAtTime(0, atTime + duration, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(atTime);
    oscillator.stop(atTime + duration);
  }
  
  private playRooftopFootstep(atTime: number): void {
    // Higher frequency for rooftop/concrete combination
    const duration = 0.12;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    oscillator.type = 'sine';
    oscillator.frequency.value = 200 + Math.random() * 60;
    
    gainNode.gain.value = 0.08;
    gainNode.gain.setTargetAtTime(0, atTime + duration, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(atTime);
    oscillator.stop(atTime + duration);
  }
  
  /** Play jump sound */
  public playJump(): void {
    if (!this.jumpSource) return;
    
    // Synthesize jump sound - quick upward pitch
    const now = this.audioContext?.currentTime || 0;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    oscillator.type = 'sine';
    oscillator.frequency.value = 300;
    gainNode.gain.value = 0.15;
    gainNode.gain.setTargetAtTime(0, now + 0.3, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 0.3);
  }
  
  /** Play landing sound */
  public playLanding(): void {
    if (!this.landingSource) return;
    
    const now = this.audioContext?.currentTime || 0;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    // Low thud sound for landing
    oscillator.type = 'sine';
    oscillator.frequency.value = 80 + Math.random() * 30;
    gainNode.gain.value = 0.2;
    gainNode.gain.setTargetAtTime(0, now + 0.2, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }
  
  /** Play sliding sound */
  public playSlide(): void {
    if (!this.slideSource) return;
    
    const now = this.audioContext?.currentTime || 0;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!gainNode) return;
    
    // Continuous sliding sound (white noise)
    gainNode.gain.value = 0.05;
    gainNode.gain.setTargetAtTime(0, now + 0.5, 0.01);
    
    // White noise source
    const buffer = this.audioContext?.createBuffer(2, this.audioContext?.sampleRate || 44100, this.audioContext?.sampleRate || 44100) || null;
    if (!buffer) return;
    
    const output = this.audioContext?.createBufferSource() || null;
    if (!output) return;
    
    // Fill buffer with white noise
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const nowBuffer = buffer.getChannelData(channel);
      for (let i = 0; i < buffer.length; i++) {
        nowBuffer[i] = Math.random() * 2 - 1;
      }
    }
    
    output.buffer = buffer;
    output.loop = true;
    output.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    output.start(now);
  }
  
  /** Play checkpoint activation sound */
  public playCheckpoint(): void {
    if (!this.checkpointSource) return;
    
    const now = this.audioContext?.currentTime || 0;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    oscillator.type = 'sine';
    oscillator.frequency.value = 440;
    gainNode.gain.value = 0.2;
    gainNode.gain.setTargetAtTime(0, now + 0.2, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 0.5);
  }
  
  /** Play level completion sound */
  public playCompletion(): void {
    if (!this.completionSource) return;
    
    const now = this.audioContext?.currentTime || 0;
    const oscillator = this.audioContext?.createOscillator() || null;
    const gainNode = this.audioContext?.createGain() || null;
    
    if (!oscillator || !gainNode) return;
    
    // Triumphant rising sequence
    oscillator.frequency.setValueAtTime(523, now); // C5
    oscillator.frequency.setValueAtTime(659, now + 0.2); // E5
    oscillator.frequency.setValueAtTime(784, now + 0.4); // G5
    oscillator.frequency.setValueAtTime(1047, now + 0.6); // C6
    
    gainNode.gain.value = 0.2;
    gainNode.gain.setTargetAtTime(0, now + 1.0, 0.01);
    
    oscillator.connect(gainNode);
    gainNode.connect(this.listener!.audioContext?.destination || this.audioContext!.destination);
    
    oscillator.start(now);
    oscillator.stop(now + 1.0);
  }
  
  dispose(): void {
    if (this.audioContext) {
      this.audioContext.close();
    }
  }
}