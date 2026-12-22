import type { PlayerEvent } from '../player/PlayerState';
import { City } from './City';
import { Foley } from './Foley';
import { Loops, type AudioFrame } from './Loops';
import { Mixer } from './Mixer';
import { Signals } from './Signals';
import { Voices } from './Voices';

/** Everything that exists once the browser has let us make a sound. */
interface Sound {
  mixer: Mixer;
  foley: Foley;
  signals: Signals;
  loops: Loops;
  city: City;
}

/** Every sound in the game, made on the spot with the Web Audio API. Silent until `unlock` is called. */
export class AudioManager {
  private sound: Sound | null = null;
  private volume = 1;

  /** Browsers only allow sound after a click or key press, so call this from one. */
  unlock(): void {
    if (this.sound) {
      this.sound.mixer.resume();
      return;
    }
    try {
      const mixer = new Mixer(new AudioContext());
      const voices = new Voices(mixer);
      this.sound = {
        mixer, foley: new Foley(voices), signals: new Signals(voices), loops: new Loops(mixer), city: new City(mixer, voices),
      };
      mixer.setVolume(this.volume);
      mixer.resume();
      document.addEventListener('visibilitychange', () => (document.hidden ? mixer.sleep() : mixer.wake()));
    } catch {
      // No Web Audio, or no sound card left to play on. The game is the same without.
    }
  }

  dispose(): void {
    this.sound?.mixer.close();
    this.sound = null;
  }

  /** From 0 to 1. */
  setVolume(volume: number): void {
    this.volume = volume;
    this.sound?.mixer.setVolume(volume);
  }

  handle(event: PlayerEvent): void {
    this.sound?.foley.handle(event);
  }

  /** `index` is the number of checkpoints reached so far. */
  checkpoint(index: number): void {
    this.sound?.signals.checkpoint(index);
  }

  finish(newBest: boolean): void {
    this.sound?.signals.finish(newBest);
  }

  fall(): void {
    this.sound?.signals.fall();
  }

  click(): void {
    this.sound?.signals.click();
  }

  /** Call once per drawn frame. */
  update(dt: number, frame: AudioFrame): void {
    this.sound?.loops.update(frame);
    this.sound?.city.update(dt);
  }
}
