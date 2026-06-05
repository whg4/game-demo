export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private currentMusicSource: AudioBufferSourceNode | null = null;
  private currentMusicKey: string = '';

  private buffers: Map<string, AudioBuffer> = new Map();

  musicVolume: number = 0.5;
  sfxVolume: number = 0.7;
  masterVolume: number = 1.0;

  private init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);
  }

  registerBuffer(key: string, buffer: AudioBuffer): void {
    this.buffers.set(key, buffer);
  }

  playSFX(key: string, volume: number = 1): void {
    this.init();
    const buffer = this.buffers.get(key);
    if (!buffer || !this.ctx || !this.sfxGain) return;

    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playMusic(key: string, loop: boolean = true): void {
    this.init();
    if (this.currentMusicKey === key) return;
    this.stopMusic();

    const buffer = this.buffers.get(key);
    if (!buffer || !this.ctx || !this.musicGain) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(this.musicGain);
    source.start();
    this.currentMusicSource = source;
    this.currentMusicKey = key;
  }

  stopMusic(fadeOutMs: number = 0): void {
    if (!this.currentMusicSource) return;
    if (fadeOutMs > 0 && this.musicGain && this.ctx) {
      this.musicGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + fadeOutMs / 1000);
      setTimeout(() => {
        this.currentMusicSource?.stop();
        this.currentMusicSource = null;
        this.currentMusicKey = '';
        if (this.musicGain) this.musicGain.gain.value = this.musicVolume;
      }, fadeOutMs);
    } else {
      this.currentMusicSource.stop();
      this.currentMusicSource = null;
      this.currentMusicKey = '';
    }
  }

  setMasterVolume(v: number): void {
    this.masterVolume = v;
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  setMusicVolume(v: number): void {
    this.musicVolume = v;
    if (this.musicGain) this.musicGain.gain.value = v;
  }

  setSFXVolume(v: number): void {
    this.sfxVolume = v;
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }

  resume(): void {
    this.ctx?.resume();
  }
}
