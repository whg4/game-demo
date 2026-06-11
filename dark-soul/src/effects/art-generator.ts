/**
 * 程序化像素美术生成器 - 32×32 像素精灵，Ember Realism 风格。
 * 预渲染到 OffscreenCanvas 缓存，运行时直接绘制。
 *
 * 色板基于 Ember Realism 设计哲学：
 * - 基底：#0d0b08 / #1a1410 / #2a2018
 * - 中间：#4a3828 / #8b7355
 * - 高亮：#c89850（金色）/ #cc3333（生命）/ #44aa44（体力）
 */
export class ArtGenerator {
  private static cache: Map<string, HTMLCanvasElement> = new Map();

  private static S = 32;

  /** 获取或创建缓存精灵 */
  private static getSprite(key: string, drawFn: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
    let canvas = ArtGenerator.cache.get(key);
    if (canvas) return canvas;

    canvas = document.createElement('canvas');
    canvas.width = ArtGenerator.S;
    canvas.height = ArtGenerator.S;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, ArtGenerator.S);
    ArtGenerator.cache.set(key, canvas);
    return canvas;
  }

  // ── 色板常量 ──

  private static readonly C = {
    // 基底
    bg: '#0d0b08',
    dark: '#1a1410',
    mid: '#2a2018',
    stone: '#4a3828',
    warm: '#8b7355',
    gold: '#c89850',
    // 功能色
    hp: '#cc3333',
    stamina: '#44aa44',
    mana: '#4488cc',
    soul: '#ffcc44',
    ring: '#cc88ff',
    // 角色色
    skin: '#ddb89a',
    skinDark: '#665544',
    armor: '#556677',
    armorDark: '#445566',
    leather: '#885522',
    blade: '#aabbcc',
    bladeDark: '#778899',
    bone: '#ddccaa',
    boneDark: '#bb9977',
    fire: '#ff6622',
    fireBright: '#ffaa44',
    fireCore: '#ffee88',
  };

  // ── 玩家精灵（4方向 × 站立/行走帧） ──

  static drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, direction: string, isHuman: boolean): void {
    const frame = Math.floor(Date.now() / 200) % 4;
    const key = `player-${direction}-${isHuman ? 'human' : 'hollow'}-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const C = ArtGenerator.C;

      // 行走偏移
      const walkOffset = [0, 1, 0, -1][frame];
      const legOffset = [0, 2, 0, -2][frame];

      // 阴影
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(m - 5, s - 3, 10, 3);

      if (direction === 'up') {
        // ── 背面 ──
        // 头盔
        c.fillStyle = '#8899aa';
        c.fillRect(m - 4, 2, 8, 6);
        c.fillStyle = '#667788';
        c.fillRect(m - 3, 3, 6, 4);
        // 身体
        c.fillStyle = C.armor;
        c.fillRect(m - 6, 8, 12, 10);
        c.fillStyle = C.armorDark;
        c.fillRect(m - 5, 9, 10, 8);
        // 肩甲
        c.fillStyle = '#778899';
        c.fillRect(m - 7, 8, 3, 4);
        c.fillRect(m + 5, 8, 3, 4);
        // 腿
        c.fillStyle = C.armorDark;
        c.fillRect(m - 4, 18 + legOffset, 3, 8);
        c.fillRect(m + 2, 18 - legOffset, 3, 8);
        c.fillStyle = '#334455';
        c.fillRect(m - 4, 24 + legOffset, 3, 4);
        c.fillRect(m + 2, 24 - legOffset, 3, 4);
        // 披风
        c.fillStyle = '#443322';
        c.fillRect(m - 5, 8, 10, 12);
      } else if (direction === 'left') {
        // ── 左侧 ──
        c.fillStyle = '#8899aa';
        c.fillRect(m - 3, 2, 6, 6);
        c.fillStyle = C.skin;
        c.fillRect(m - 2, 4, 3, 3);
        c.fillStyle = '#334';
        c.fillRect(m - 2, 5, 1, 1);
        c.fillStyle = C.armor;
        c.fillRect(m - 5, 8, 8, 10);
        c.fillStyle = C.leather;
        c.fillRect(m - 4, 18, 3, 1);
        c.fillStyle = C.armorDark;
        c.fillRect(m - 4, 19 + legOffset, 3, 7);
        c.fillRect(m + 1, 19 - legOffset, 3, 7);
        c.fillStyle = '#334455';
        c.fillRect(m - 4, 25 + legOffset, 3, 3);
        c.fillRect(m + 1, 25 - legOffset, 3, 3);
        // 武器（左侧持剑）
        c.fillStyle = C.blade;
        c.fillRect(m - 8, 6, 2, 14);
        c.fillStyle = C.bladeDark;
        c.fillRect(m - 7, 7, 1, 12);
        c.fillStyle = C.leather;
        c.fillRect(m - 9, 10, 4, 2);
      } else if (direction === 'right') {
        // ── 右侧 ──
        c.fillStyle = '#8899aa';
        c.fillRect(m - 3, 2, 6, 6);
        c.fillStyle = C.skin;
        c.fillRect(m - 1, 4, 3, 3);
        c.fillStyle = '#334';
        c.fillRect(m + 1, 5, 1, 1);
        c.fillStyle = C.armor;
        c.fillRect(m - 3, 8, 8, 10);
        c.fillStyle = C.leather;
        c.fillRect(m - 2, 18, 3, 1);
        c.fillStyle = C.armorDark;
        c.fillRect(m - 3, 19 + legOffset, 3, 7);
        c.fillRect(m + 2, 19 - legOffset, 3, 7);
        c.fillStyle = '#334455';
        c.fillRect(m - 3, 25 + legOffset, 3, 3);
        c.fillRect(m + 2, 25 - legOffset, 3, 3);
        // 武器（右侧持剑）
        c.fillStyle = C.blade;
        c.fillRect(m + 6, 6, 2, 14);
        c.fillStyle = C.bladeDark;
        c.fillRect(m + 7, 7, 1, 12);
        c.fillStyle = C.leather;
        c.fillRect(m + 5, 10, 4, 2);
      } else {
        // ── 正面（默认）──
        // 头盔
        c.fillStyle = '#8899aa';
        c.fillRect(m - 4, 2, 8, 6);
        c.fillStyle = '#667788';
        c.fillRect(m - 3, 3, 6, 4);
        // 面罩
        c.fillStyle = isHuman ? C.skin : C.skinDark;
        c.fillRect(m - 3, 5, 6, 3);
        // 眼睛
        c.fillStyle = isHuman ? '#334' : '#cc4444';
        c.fillRect(m - 2, 6, 1, 1);
        c.fillRect(m + 2, 6, 1, 1);
        // 身体铠甲
        c.fillStyle = C.armor;
        c.fillRect(m - 6, 8, 12, 10);
        c.fillStyle = C.armorDark;
        c.fillRect(m - 5, 9, 10, 8);
        // 肩甲
        c.fillStyle = '#778899';
        c.fillRect(m - 7, 8, 3, 4);
        c.fillRect(m + 5, 8, 3, 4);
        // 腰带
        c.fillStyle = C.leather;
        c.fillRect(m - 5, 18, 10, 2);
        // 腿
        c.fillStyle = C.armorDark;
        c.fillRect(m - 4, 20 + legOffset, 3, 6);
        c.fillRect(m + 2, 20 - legOffset, 3, 6);
        // 靴子
        c.fillStyle = '#334455';
        c.fillRect(m - 4, 26 + legOffset, 3, 4);
        c.fillRect(m + 2, 26 - legOffset, 3, 4);
        // 武器（右侧）
        c.fillStyle = C.blade;
        c.fillRect(m + 7, 6, 2, 14);
        c.fillStyle = C.bladeDark;
        c.fillRect(m + 8, 7, 1, 12);
        c.fillStyle = C.leather;
        c.fillRect(m + 6, 10, 4, 2);
      }

      // 人形态光晕
      if (isHuman) {
        c.fillStyle = 'rgba(255, 220, 150, 0.08)';
        c.fillRect(0, 0, s, s);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── 敌人精灵 ──

  static drawEnemy(ctx: CanvasRenderingContext2D, x: number, y: number, enemyType: string, isAlert: boolean): void {
    const frame = Math.floor(Date.now() / 300) % 4;
    const key = `enemy-${enemyType}-${isAlert ? 'alert' : 'idle'}-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const C = ArtGenerator.C;
      const legOff = [0, 2, 0, -2][frame];

      // 阴影
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(m - 4, s - 3, 8, 3);

      switch (enemyType) {
        case 'hollow-soldier':
        case 'hollow':
          // 空心人 — 枯萎皮肤 + 破烂衣物
          c.fillStyle = C.skinDark;
          c.fillRect(m - 3, 2, 6, 6);
          c.fillStyle = isAlert ? '#cc4444' : '#553322';
          c.fillRect(m - 2, 4, 1, 1);
          c.fillRect(m + 2, 4, 1, 1);
          c.fillStyle = '#554433';
          c.fillRect(m - 5, 8, 10, 10);
          c.fillStyle = '#443322';
          c.fillRect(m - 4, 9, 8, 8);
          c.fillStyle = '#443322';
          c.fillRect(m - 3, 18 + legOff, 3, 8);
          c.fillRect(m + 1, 18 - legOff, 3, 8);
          c.fillStyle = '#332211';
          c.fillRect(m - 3, 24 + legOff, 3, 4);
          c.fillRect(m + 1, 24 - legOff, 3, 4);
          c.fillStyle = '#888';
          c.fillRect(m + 6, 4, 2, 12);
          break;

        case 'skeleton':
          // 骷髅 — 骨白色 + 眼窝
          c.fillStyle = C.bone;
          c.fillRect(m - 3, 2, 6, 6);
          c.fillStyle = '#111';
          c.fillRect(m - 2, 4, 1, 2);
          c.fillRect(m + 2, 4, 1, 2);
          c.fillRect(m - 1, 6, 2, 1);
          c.fillStyle = C.boneDark;
          c.fillRect(m - 2, 8, 1, 10);
          c.fillRect(m + 2, 8, 1, 10);
          c.fillRect(m - 1, 8, 2, 10);
          // 肋骨
          c.fillStyle = C.bone;
          c.fillRect(m - 2, 10, 5, 1);
          c.fillRect(m - 2, 13, 5, 1);
          c.fillStyle = C.boneDark;
          c.fillRect(m - 3, 18 + legOff, 2, 8);
          c.fillRect(m + 2, 18 - legOff, 2, 8);
          c.fillStyle = '#aa9966';
          c.fillRect(m - 3, 24 + legOff, 2, 4);
          c.fillRect(m + 2, 24 - legOff, 2, 4);
          c.fillStyle = '#aaa';
          c.fillRect(m + 5, 6, 1, 10);
          break;

        case 'darkwraith':
          // 黑骑士 — 焦黑铠甲 + 红眼
          c.fillStyle = '#222';
          c.fillRect(m - 4, 2, 8, 6);
          c.fillStyle = '#cc2222';
          c.fillRect(m - 2, 4, 1, 1);
          c.fillRect(m + 2, 4, 1, 1);
          c.fillStyle = '#1a1a1a';
          c.fillRect(m - 6, 8, 12, 10);
          c.fillStyle = '#333';
          c.fillRect(m - 5, 9, 10, 8);
          // 肩甲
          c.fillStyle = '#444';
          c.fillRect(m - 7, 8, 3, 5);
          c.fillRect(m + 5, 8, 3, 5);
          c.fillStyle = '#2a2a2a';
          c.fillRect(m - 4, 18 + legOff, 3, 8);
          c.fillRect(m + 2, 18 - legOff, 3, 8);
          c.fillStyle = '#333';
          c.fillRect(m - 4, 24 + legOff, 3, 4);
          c.fillRect(m + 2, 24 - legOff, 3, 4);
          // 大剑
          c.fillStyle = '#555';
          c.fillRect(m + 7, 2, 2, 16);
          c.fillStyle = '#777';
          c.fillRect(m + 8, 3, 1, 14);
          c.fillStyle = '#444';
          c.fillRect(m + 5, 6, 6, 2);
          break;

        default:
          // 通用敌人
          c.fillStyle = '#775544';
          c.fillRect(m - 3, 2, 6, 6);
          c.fillStyle = isAlert ? '#cc4444' : '#442211';
          c.fillRect(m - 2, 4, 1, 1);
          c.fillRect(m + 2, 4, 1, 1);
          c.fillStyle = '#664433';
          c.fillRect(m - 5, 8, 10, 10);
          c.fillStyle = '#553322';
          c.fillRect(m - 3, 18 + legOff, 3, 8);
          c.fillRect(m + 1, 18 - legOff, 3, 8);
          c.fillStyle = '#443322';
          c.fillRect(m - 3, 24 + legOff, 3, 4);
          c.fillRect(m + 1, 24 - legOff, 3, 4);
          break;
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── Boss精灵 ──

  static drawBoss(ctx: CanvasRenderingContext2D, x: number, y: number, bossId: string, phase: number): void {
    const frame = Math.floor(Date.now() / 400) % 4;
    const key = `boss-${bossId}-p${phase}-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const C = ArtGenerator.C;
      const breathe = [0, 1, 0, -1][frame];

      const colors: Record<string, [string, string, string]> = {
        'ash-judge': ['#884422', '#aa6633', '#cc8844'],
        'crystal-sage': ['#4466aa', '#6688cc', '#88aaff'],
        'cathedral-guardian': ['#443322', '#665544', '#886644'],
        'skeleton-lord': ['#ccbb99', '#eeddcc', '#ffffff'],
        'twin-princes': ['#8844aa', '#aa66cc', '#cc88ee'],
      };
      const cols = colors[bossId] || colors['ash-judge'];
      const phaseColor = cols[Math.min(phase - 1, cols.length - 1)];

      // 阴影
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.fillRect(m - 8, s - 3, 16, 3);

      // 头部
      c.fillStyle = phaseColor;
      c.fillRect(m - 5, 2 + breathe, 10, 8);
      c.fillStyle = cols[0];
      c.fillRect(m - 4, 3 + breathe, 8, 6);
      // 眼睛
      const eyeColor = phase >= 3 ? '#ff4444' : phase >= 2 ? '#ffaa44' : '#ffcc88';
      c.fillStyle = eyeColor;
      c.fillRect(m - 3, 5 + breathe, 2, 2);
      c.fillRect(m + 2, 5 + breathe, 2, 2);

      // 身体
      c.fillStyle = cols[0];
      c.fillRect(m - 8, 10, 16, 10);
      c.fillStyle = phaseColor;
      c.fillRect(m - 7, 11, 14, 8);

      // 肩甲
      c.fillStyle = '#444';
      c.fillRect(m - 10, 10, 4, 6);
      c.fillRect(m + 7, 10, 4, 6);

      // 腿
      c.fillStyle = cols[0];
      c.fillRect(m - 6, 20, 4, 6);
      c.fillRect(m + 3, 20, 4, 6);
      c.fillStyle = '#333';
      c.fillRect(m - 6, 26, 4, 4);
      c.fillRect(m + 3, 26, 4, 4);

      // 武器
      c.fillStyle = '#aaa';
      c.fillRect(m + 10, 4, 2, 18);
      c.fillStyle = '#888';
      c.fillRect(m + 11, 5, 1, 16);
      c.fillStyle = '#666';
      c.fillRect(m + 8, 8, 6, 3);

      // 阶段光环
      if (phase >= 2) {
        const alpha = 0.08 * phase;
        c.fillStyle = `rgba(255, 100, 0, ${alpha})`;
        c.fillRect(0, 0, s, s);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── 篝火 ──

  static drawBonfire(ctx: CanvasRenderingContext2D, x: number, y: number, isActive: boolean): void {
    const frame = Math.floor(Date.now() / 150) % 4;
    const key = `bonfire-${isActive ? 'active' : 'inactive'}-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const C = ArtGenerator.C;
      const flicker = [0, 1, -1, 0][frame];

      // 底座石头
      c.fillStyle = '#554433';
      c.fillRect(m - 6, 22, 12, 8);
      c.fillStyle = '#665544';
      c.fillRect(m - 5, 20, 10, 4);
      c.fillStyle = '#776655';
      c.fillRect(m - 4, 19, 8, 2);

      // 木柴
      c.fillStyle = '#553311';
      c.fillRect(m - 5, 14, 3, 8);
      c.fillRect(m + 3, 14, 3, 8);
      c.fillRect(m - 4, 16, 8, 2);
      c.fillStyle = '#442200';
      c.fillRect(m - 3, 15, 2, 6);
      c.fillRect(m + 2, 15, 2, 6);

      if (isActive) {
        // 外焰
        c.fillStyle = C.fire;
        c.fillRect(m - 4 + flicker, 6, 8, 10);
        c.fillRect(m - 3, 4 + flicker, 6, 2);
        // 中焰
        c.fillStyle = C.fireBright;
        c.fillRect(m - 3, 8, 6, 6);
        c.fillRect(m - 2, 6 + flicker, 4, 2);
        // 内焰
        c.fillStyle = C.fireCore;
        c.fillRect(m - 1, 10, 3, 4);
        // 火星
        if (frame === 1) {
          c.fillStyle = '#ffcc44';
          c.fillRect(m - 5, 3, 1, 1);
          c.fillRect(m + 5, 5, 1, 1);
        }
        // 光晕
        c.fillStyle = 'rgba(255, 150, 50, 0.1)';
        c.fillRect(m - 8, 2, 16, 16);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── 物品掉落 ──

  static drawItemDrop(ctx: CanvasRenderingContext2D, x: number, y: number, itemType: string): void {
    const frame = Math.floor(Date.now() / 200) % 4;
    const key = `item-${itemType}-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const bob = [0, -1, 0, 1][frame];

      const colors: Record<string, string> = {
        weapon: '#aabbcc',
        armor: '#4488cc',
        ring: '#cc88ff',
        consumable: '#44cc44',
        soul: '#ffcc44',
        material: '#cc8844',
        key: '#cc44cc',
        humanity: '#ff88cc',
      };
      const col = colors[itemType] || '#ffcc44';

      // 发光底座
      c.fillStyle = col.replace(')', ', 0.12)').replace('rgb', 'rgba');
      c.fillRect(m - 5, m - 5 + bob, 10, 10);

      // 物品形状
      if (itemType === 'weapon') {
        // 剑形
        c.fillStyle = col;
        c.fillRect(m, 4 + bob, 2, 14);
        c.fillStyle = '#885522';
        c.fillRect(m - 2, 10 + bob, 6, 2);
      } else if (itemType === 'armor') {
        // 盾形
        c.fillStyle = col;
        c.fillRect(m - 3, 6 + bob, 6, 8);
        c.fillStyle = '#3377aa';
        c.fillRect(m - 2, 7 + bob, 4, 6);
      } else if (itemType === 'ring') {
        // 环形
        c.fillStyle = col;
        c.fillRect(m - 3, 8 + bob, 6, 6);
        c.fillStyle = '#1a1410';
        c.fillRect(m - 1, 10 + bob, 2, 2);
      } else {
        // 通用发光方块
        c.fillStyle = col;
        c.fillRect(m - 3, 8 + bob, 6, 6);
        c.fillStyle = 'rgba(255,255,255,0.4)';
        c.fillRect(m - 1, 10 + bob, 2, 2);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── NPC ──

  static drawNPC(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const frame = Math.floor(Date.now() / 500) % 2;
    const key = `npc-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const C = ArtGenerator.C;
      const breathe = [0, 1][frame];

      // 阴影
      c.fillStyle = 'rgba(0,0,0,0.2)';
      c.fillRect(m - 4, s - 3, 8, 3);

      // 帽子（宽檐）
      c.fillStyle = '#885522';
      c.fillRect(m - 6, 2, 12, 2);
      c.fillRect(m - 4, 0, 8, 3);
      // 头
      c.fillStyle = C.skin;
      c.fillRect(m - 3, 3 + breathe, 6, 5);
      // 眼睛
      c.fillStyle = '#334';
      c.fillRect(m - 2, 5 + breathe, 1, 1);
      c.fillRect(m + 2, 5 + breathe, 1, 1);
      // 身体（长袍）
      c.fillStyle = '#664422';
      c.fillRect(m - 5, 8, 10, 12);
      c.fillStyle = '#775533';
      c.fillRect(m - 4, 9, 8, 10);
      // 腰带
      c.fillStyle = '#553311';
      c.fillRect(m - 4, 18, 8, 2);
      // 腿
      c.fillStyle = '#553311';
      c.fillRect(m - 3, 20, 3, 6);
      c.fillRect(m + 1, 20, 3, 6);
      c.fillStyle = '#442200';
      c.fillRect(m - 3, 26, 3, 4);
      c.fillRect(m + 1, 26, 3, 4);
      // 背包
      c.fillStyle = '#553311';
      c.fillRect(m + 5, 10, 4, 6);
      c.fillStyle = '#664422';
      c.fillRect(m + 6, 11, 2, 4);
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── 传送门 ──

  static drawPortal(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const frame = Math.floor(Date.now() / 100) % 8;
    const key = `portal-f${frame}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = s / 2;
      const rot = (frame / 8) * Math.PI * 2;

      // 外光环
      c.fillStyle = 'rgba(100, 150, 255, 0.15)';
      c.beginPath();
      c.arc(m, m, 14, 0, Math.PI * 2);
      c.fill();

      // 中环
      c.fillStyle = 'rgba(150, 200, 255, 0.3)';
      c.beginPath();
      c.arc(m, m, 10, 0, Math.PI * 2);
      c.fill();

      // 内环
      c.fillStyle = 'rgba(180, 220, 255, 0.5)';
      c.beginPath();
      c.arc(m, m, 6, 0, Math.PI * 2);
      c.fill();

      // 核心
      c.fillStyle = '#aaccff';
      c.beginPath();
      c.arc(m, m, 3, 0, Math.PI * 2);
      c.fill();

      // 旋转粒子
      for (let i = 0; i < 4; i++) {
        const angle = rot + (i * Math.PI / 2);
        const px = m + Math.cos(angle) * 10;
        const py = m + Math.sin(angle) * 10;
        c.fillStyle = 'rgba(200, 230, 255, 0.6)';
        c.fillRect(px - 1, py - 1, 2, 2);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── 陷阱 ──

  static drawSpikeTrap(ctx: CanvasRenderingContext2D, x: number, y: number, isActive: boolean): void {
    const key = `spike-${isActive ? 'on' : 'off'}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      // 地板
      c.fillStyle = '#333';
      c.fillRect(2, 20, 28, 10);
      c.fillStyle = '#444';
      c.fillRect(4, 18, 24, 4);
      if (isActive) {
        // 尖刺弹出
        for (let i = 0; i < 5; i++) {
          const sx = 4 + i * 5;
          c.fillStyle = '#666';
          c.fillRect(sx, 6, 3, 14);
          c.fillStyle = '#999';
          c.fillRect(sx, 3, 3, 5);
          c.fillStyle = '#bbb';
          c.fillRect(sx + 1, 1, 1, 3);
        }
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.S / 2, y - ArtGenerator.S / 2);
  }

  // ── Tilemap 瓦片 ──

  static drawTile(ctx: CanvasRenderingContext2D, x: number, y: number, tileType: number, tileSize: number): void {
    const key = `tile-${tileType}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const tileColors: Record<number, string> = {
        0: '#1a1510',
        1: '#3a3530',
        2: '#2a2520',
        3: '#223322',
        4: '#333344',
        5: '#443322',
        6: '#334455',
        7: '#554433',
        8: '#2a2a2a',
        9: '#3a2a1a',
        10: '#333333',
      };
      const col = tileColors[tileType] || '#222';
      c.fillStyle = col;
      c.fillRect(0, 0, s, s);

      if (tileType === 1) {
        // 墙壁 — 砖缝纹理
        c.fillStyle = 'rgba(0,0,0,0.12)';
        for (let row = 0; row < 4; row++) {
          c.fillRect(0, row * 8 + 3, s, 1);
          const offset = row % 2 === 0 ? 0 : 8;
          c.fillRect(offset + 8, row * 8, 1, 8);
          c.fillRect(offset + 24, row * 8, 1, 8);
        }
        c.fillStyle = 'rgba(255,255,255,0.03)';
        c.fillRect(0, 0, s, 1);
      } else if (tileType === 2 || tileType === 4) {
        // 地板 — 石板纹理
        c.fillStyle = 'rgba(255,255,255,0.04)';
        c.fillRect(0, 0, 16, 16);
        c.fillRect(16, 16, 16, 16);
        c.fillStyle = 'rgba(0,0,0,0.06)';
        c.fillRect(16, 0, 1, 16);
        c.fillRect(0, 16, 16, 1);
      } else if (tileType === 3) {
        // 草地
        c.fillStyle = 'rgba(50, 100, 30, 0.25)';
        c.fillRect(3, 4, 1, 3);
        c.fillRect(10, 7, 1, 3);
        c.fillRect(18, 3, 1, 3);
        c.fillRect(25, 9, 1, 3);
        c.fillRect(7, 20, 1, 3);
        c.fillRect(22, 22, 1, 3);
      } else if (tileType === 6) {
        // 水面
        c.fillStyle = 'rgba(100, 150, 255, 0.1)';
        c.fillRect(0, 8, s, 1);
        c.fillRect(6, 20, s - 6, 1);
      }
    });

    if (tileSize !== ArtGenerator.S) {
      ctx.drawImage(sprite, x, y, tileSize, tileSize);
    } else {
      ctx.drawImage(sprite, x, y);
    }
  }

  /** 清除缓存 */
  static clearCache(): void {
    ArtGenerator.cache.clear();
  }
}
