/** 音频管理器 — BGM 播放/切换、SFX 播放、主音量/BGM/SFX 分轨控制 */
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

  // ── 背景音乐 ──

  playMusic(key: string, loop: boolean = true): void {
    this.init();
    if (!this.ctx || !this.musicGain) return;
    if (this.currentMusicKey === key) return;

    this.stopMusic(0);
    this.currentMusicKey = key;

    const buffer = this.generateMusicBuffer(key);
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(this.musicGain);
    source.start();
    this.currentMusicSource = source;
  }

  stopMusic(fadeMs: number = 500): void {
    if (!this.currentMusicSource || !this.musicGain || !this.ctx) return;

    if (fadeMs > 0) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0, now + fadeMs / 1000);
      const src = this.currentMusicSource;
      setTimeout(() => {
        try { src.stop(); } catch {}
      }, fadeMs);
    } else {
      try { this.currentMusicSource.stop(); } catch {}
    }
    this.currentMusicSource = null;
    this.currentMusicKey = '';

    // 恢复音量
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
  }

  crossfadeMusic(key: string, fadeMs: number = 1000): void {
    if (this.currentMusicKey === key) return;
    this.stopMusic(fadeMs);
    this.currentMusicKey = '';
    setTimeout(() => this.playMusic(key), fadeMs);
  }

  private generateMusicBuffer(key: string): AudioBuffer | null {
    if (!this.ctx) return null;
    const sr = this.ctx.sampleRate;

    switch (key) {
      case 'menu': return this.genMenuMusic(sr);
      case 'bonfire': return this.genBonfireMusic(sr);
      case 'tomb':
      case 'level-01': return this.genTombMusic(sr);
      case 'settlement':
      case 'level-02': return this.genSettlementMusic(sr);
      case 'level-03': return this.genTombMusic(sr); // 教堂复用墓穴氛围
      case 'level-04': return this.genTombMusic(sr); // 墓地复用墓穴氛围
      case 'level-05': return this.genSettlementMusic(sr); // 城堡用聚落氛围
      case 'level-hub': return this.genBonfireMusic(sr); // Hub用篝火音乐
      case 'combat': return this.genCombatMusic(sr);
      case 'boss': return this.genBossMusic(sr);
      case 'death': return this.genDeathMusic(sr);
      default: return null;
    }
  }

  // 主菜单：低沉管风琴，缓慢
  private genMenuMusic(sr: number): AudioBuffer {
    const dur = 16;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    const notes = [65.41, 82.41, 98.0, 110.0]; // C2, E2, G2, A2
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.min(1, t * 2) * Math.min(1, (dur - t) * 2) * 0.15;
      let s = 0;
      for (const f of notes) {
        s += Math.sin(2 * Math.PI * f * t) * 0.3;
        s += Math.sin(2 * Math.PI * f * 2 * t) * 0.1;
      }
      // 缓慢颤音
      s *= 1 + 0.05 * Math.sin(2 * Math.PI * 0.3 * t);
      L[i] = s * env;
      R[i] = s * env * 0.95 + Math.sin(2 * Math.PI * 0.1 * t) * 0.01;
    }
    return buf;
  }

  // 篝火：温暖吉他/竖琴循环
  private genBonfireMusic(sr: number): AudioBuffer {
    const dur = 12;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    // 温暖和弦进行：Am - F - C - G
    const chords = [
      [220, 261.63, 329.63], // Am
      [174.61, 220, 261.63], // F
      [130.81, 164.81, 196], // C
      [196, 246.94, 293.66], // G
    ];
    const chordDur = dur / 4;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const ci = Math.floor(t / chordDur) % 4;
      const ct = t % chordDur;
      const env = Math.min(1, ct * 3) * Math.min(1, (chordDur - ct) * 3) * 0.1;
      let s = 0;
      for (const f of chords[ci]) {
        s += Math.sin(2 * Math.PI * f * t) * 0.25;
        // 泛音
        s += Math.sin(2 * Math.PI * f * 2 * t) * 0.08;
      }
      // 柔和脉动
      s *= 1 + 0.1 * Math.sin(2 * Math.PI * 0.5 * t);
      L[i] = s * env;
      R[i] = s * env * 0.97;
    }
    return buf;
  }

  // 墓穴探索：寂静+滴水回声，低频
  private genTombMusic(sr: number): AudioBuffer {
    const dur = 20;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    // 低频无人机
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = 0.08;
      let s = Math.sin(2 * Math.PI * 40 * t) * 0.4;
      s += Math.sin(2 * Math.PI * 60 * t) * 0.2;
      // 偶尔的滴水声
      const dripInterval = 3.7;
      const dripT = t % dripInterval;
      if (dripT < 0.1) {
        const dripFreq = 2000 * Math.exp(-dripT * 40);
        s += Math.sin(2 * Math.PI * dripFreq * dripT) * Math.exp(-dripT * 20) * 0.3;
      }
      // 随机低频隆隆声
      s += Math.sin(2 * Math.PI * 30 * t + Math.sin(2 * Math.PI * 0.05 * t) * 2) * 0.15;
      L[i] = s * env;
      R[i] = s * env + (t % 5.1 < 0.15 ? Math.sin(2 * Math.PI * 1800 * (t % 5.1)) * Math.exp(-(t % 5.1) * 30) * 0.05 : 0);
    }
    return buf;
  }

  // 不死聚落：环境音+远处嘶吼
  private genSettlementMusic(sr: number): AudioBuffer {
    const dur = 18;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let s = 0;
      // 风声（过滤噪声近似）
      s += Math.sin(2 * Math.PI * 50 * t + Math.sin(2 * Math.PI * 0.08 * t) * 3) * 0.2;
      s += Math.sin(2 * Math.PI * 73 * t) * 0.1;
      // 远处嘶吼（缓慢调制）
      const moan = Math.sin(2 * Math.PI * 120 * t) * Math.max(0, Math.sin(2 * Math.PI * 0.15 * t) - 0.7) * 0.4;
      s += moan;
      // 低频脉动
      s += Math.sin(2 * Math.PI * 35 * t) * 0.15 * (1 + 0.3 * Math.sin(2 * Math.PI * 0.2 * t));
      const env = 0.1;
      L[i] = s * env;
      R[i] = s * env * 0.93;
    }
    return buf;
  }

  // 战斗：紧张弦乐，节奏加快
  private genCombatMusic(sr: number): AudioBuffer {
    const dur = 8;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    const bpm = 140;
    const beatDur = 60 / bpm;
    // 紧张和弦：Dm - Bb - Gm - A
    const chords = [
      [146.83, 174.61, 220], // Dm
      [116.54, 146.83, 174.61], // Bb
      [98, 116.54, 146.83], // Gm
      [110, 138.59, 164.81], // A
    ];
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const beat = t / beatDur;
      const ci = Math.floor(beat / 2) % 4;
      const ct = beat % 1;
      // 鼓点脉冲
      const kick = ct < 0.05 ? Math.sin(2 * Math.PI * 80 * ct) * Math.exp(-ct * 30) * 0.4 : 0;
      // 弦乐
      let s = kick;
      for (const f of chords[ci]) {
        s += Math.sin(2 * Math.PI * f * t) * 0.15;
        s += Math.sin(2 * Math.PI * f * 1.5 * t) * 0.05; // 五度泛音
      }
      // 紧张感调制
      s *= 1 + 0.15 * Math.sin(2 * Math.PI * 4 * t);
      const env = 0.12;
      L[i] = s * env;
      R[i] = s * env * 0.96;
    }
    return buf;
  }

  // Boss战：激昂管弦
  private genBossMusic(sr: number): AudioBuffer {
    const dur = 10;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    const bpm = 160;
    const beatDur = 60 / bpm;
    // 史诗和弦：Em - C - D - B
    const chords = [
      [82.41, 123.47, 164.81], // E minor
      [65.41, 98, 130.81], // C
      [73.42, 110, 146.83], // D
      [61.74, 92.5, 123.47], // B
    ];
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const beat = t / beatDur;
      const ci = Math.floor(beat / 2) % 4;
      const ct = beat % 1;
      // 低音鼓
      const kick = ct < 0.06 ? Math.sin(2 * Math.PI * 60 * ct) * Math.exp(-ct * 25) * 0.5 : 0;
      // 高音钹（近似）
      const hihat = (ct % 0.5) < 0.02 ? (Math.random() * 2 - 1) * Math.exp(-(ct % 0.5) * 60) * 0.15 : 0;
      let s = kick + hihat;
      // 弦乐和声
      for (const f of chords[ci]) {
        s += Math.sin(2 * Math.PI * f * t) * 0.2;
        s += Math.sin(2 * Math.PI * f * 2 * t) * 0.06;
        s += Math.sin(2 * Math.PI * f * 3 * t) * 0.03;
      }
      // 铜管旋律音（简化）
      const melodyF = chords[ci][2] * 2;
      s += Math.sin(2 * Math.PI * melodyF * t) * 0.1 * (ct < 0.8 ? 1 : 0);
      const env = 0.13;
      L[i] = s * env;
      R[i] = s * env * 0.94;
    }
    return buf;
  }

  // 死亡：低沉哀伤，A小调不协和，缓慢
  private genDeathMusic(sr: number): AudioBuffer {
    const dur = 20;
    const len = sr * dur;
    const buf = this.ctx!.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    // A小调低频和弦：Am - Dm - Em - Am（悲伤进行）
    const chords = [
      [55, 65.41, 82.41],      // Am (A2, C3, E3)
      [55, 73.42, 87.31],      // Dm (A2, D3, F3)
      [41.2, 61.74, 82.41],    // E (E2, B2, E3)
      [55, 65.41, 77.78],      // Am (A2, C3, Eb3 - 小调降音)
    ];
    const chordDur = dur / 4;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const ci = Math.floor(t / chordDur) % 4;
      const ct = t % chordDur;
      // 缓慢淡入淡出
      const env = Math.min(1, t * 0.5) * Math.min(1, (dur - t) * 0.5) * 0.12;
      let s = 0;
      for (const f of chords[ci]) {
        s += Math.sin(2 * Math.PI * f * t) * 0.3;
        // 微弱泛音增加空灵感
        s += Math.sin(2 * Math.PI * f * 2 * t) * 0.05;
      }
      // 缓慢不协和震音（增四度 - "魔鬼音程"）
      s += Math.sin(2 * Math.PI * 55 * t) * 0.1 * (1 + 0.2 * Math.sin(2 * Math.PI * 0.08 * t));
      // 低沉心跳般的脉动
      const heartbeat = 0.4;
      const beatPhase = (t % (60 / heartbeat / 60 * 2)) / (60 / heartbeat / 60 * 2);
      const beatEnv = beatPhase < 0.1 ? Math.sin(beatPhase * Math.PI / 0.1) * 0.15 : 0;
      s += Math.sin(2 * Math.PI * 36 * t) * beatEnv;
      // 空间感：左右声道微妙延迟
      L[i] = s * env;
      R[i] = s * env * 0.92 + Math.sin(2 * Math.PI * 44 * t) * 0.015 * env;
    }
    return buf;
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
