export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private currentMusicSource: AudioBufferSourceNode | null = null;
  private currentMusicKey: string = '';

  musicVolume: number = 0.4;
  sfxVolume: number = 0.6;
  masterVolume: number = 1.0;

  private init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.masterVolume;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);
  }

  // ── 合成音效 ──

  playSFX(name: string, volume: number = 1): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.value = volume * 0.3;
    gain.connect(this.sfxGain);

    switch (name) {
      case 'swing-light':
        this.synthSwing(gain, t, 0.08, 800, 200);
        break;
      case 'swing-heavy':
        this.synthSwing(gain, t, 0.15, 400, 100);
        break;
      case 'hit':
        this.synthHit(gain, t, 0.1);
        break;
      case 'hit-critical':
        this.synthHit(gain, t, 0.18);
        break;
      case 'block':
        this.synthBlock(gain, t);
        break;
      case 'parry':
        this.synthParry(gain, t);
        break;
      case 'dodge':
        this.synthDodge(gain, t);
        break;
      case 'hurt':
        this.synthHurt(gain, t);
        break;
      case 'death':
        this.synthDeath(gain, t);
        break;
      case 'pickup':
        this.synthPickup(gain, t);
        break;
      case 'bonfire':
        this.synthBonfire(gain, t);
        break;
      case 'levelup':
        this.synthLevelup(gain, t);
        break;
      case 'heal':
        this.synthHeal(gain, t);
        break;
      case 'boss-phase':
        this.synthBossPhase(gain, t);
        break;
      case 'trap':
        this.synthTrap(gain, t);
        break;
    }
  }

  // 挥砍声（噪声+快速频率下降）
  private synthSwing(dest: GainNode, t: number, dur: number, freqStart: number, freqEnd: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + dur);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + dur);
  }

  // 命中声（低频脉冲+噪声）
  private synthHit(dest: GainNode, t: number, dur: number): void {
    const ctx = this.ctx!;
    // 低频脉冲
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + dur);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + dur);
    // 噪声
    const noise = this.createNoise(dest, t, dur * 0.5);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + dur);
  }

  // 格挡声（金属碰撞）
  private synthBlock(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.08);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.08);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  }

  // 弹反声（高频金属+闪光）
  private synthParry(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2000, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.15);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.15);
    // 叠加高频
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 3000;
    const g2 = ctx.createGain();
    g2.gain.value = 0.1;
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc2.connect(g2);
    g2.connect(dest);
    osc2.start(t);
    osc2.stop(t + 0.1);
    dest.gain.setValueAtTime(dest.gain.value * 1.5, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  }

  // 闪避声（快速气流）
  private synthDodge(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const noise = this.createNoise(dest, t, 0.15);
    dest.gain.setValueAtTime(dest.gain.value * 0.5, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  }

  // 受伤声（低频下降）
  private synthHurt(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.15);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.15);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  }

  // 死亡声（低沉下降+噪声）
  private synthDeath(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.8);
    this.createNoise(dest, t, 0.4);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.linearRampToValueAtTime(0, t + 0.8);
  }

  // 拾取声（上升音阶）
  private synthPickup(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.15);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  }

  // 篝火声（温暖和弦）
  private synthBonfire(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    [261, 329, 392].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + i * 0.05);
      g.gain.linearRampToValueAtTime(0.15, t + i * 0.05 + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      osc.connect(g);
      g.connect(dest);
      osc.start(t + i * 0.05);
      osc.stop(t + 0.8);
    });
  }

  // 升级声（上升琶音）
  private synthLevelup(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + i * 0.08);
      g.gain.linearRampToValueAtTime(0.2, t + i * 0.08 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.3);
      osc.connect(g);
      g.connect(dest);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.3);
    });
  }

  // 治愈声（柔和上升）
  private synthHeal(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.linearRampToValueAtTime(800, t + 0.3);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.4);
    dest.gain.setValueAtTime(dest.gain.value * 0.5, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  }

  // Boss阶段转换声（低沉轰鸣）
  private synthBossPhase(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.linearRampToValueAtTime(40, t + 0.5);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.6);
    this.createNoise(dest, t, 0.3);
    dest.gain.setValueAtTime(dest.gain.value * 2, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  }

  // 陷阱声（尖锐弹出）
  private synthTrap(dest: GainNode, t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1000, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.05);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + 0.08);
    dest.gain.setValueAtTime(dest.gain.value, t);
    dest.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  }

  // 白噪声生成
  private createNoise(dest: GainNode, t: number, dur: number): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const bufferSize = ctx.sampleRate * dur;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    source.connect(g);
    g.connect(dest);
    source.start(t);
    source.stop(t + dur);
    return source;
  }

  // ── 音量控制 ──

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
