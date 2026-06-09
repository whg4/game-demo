/**
 * 程序化像素美术生成器 - 用 Canvas 绘制 16x16 像素精灵。
 * 所有精灵预渲染到 OffscreenCanvas 缓存，运行时直接绘制。
 */
export class ArtGenerator {
  private static cache: Map<string, HTMLCanvasElement> = new Map();

  private static SPRITE_SIZE = 16;

  /** 获取或创建缓存精灵 */
  private static getSprite(key: string, drawFn: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
    let canvas = ArtGenerator.cache.get(key);
    if (canvas) return canvas;

    canvas = document.createElement('canvas');
    canvas.width = ArtGenerator.SPRITE_SIZE;
    canvas.height = ArtGenerator.SPRITE_SIZE;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, ArtGenerator.SPRITE_SIZE);
    ArtGenerator.cache.set(key, canvas);
    return canvas;
  }

  // ── 玩家精灵 ──

  static drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, direction: string, isHuman: boolean): void {
    const key = `player-${direction}-${isHuman ? 'human' : 'hollow'}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // 头盔（银色）
      c.fillStyle = '#8899aa';
      c.fillRect(m - 3, 0, 6, 4);
      c.fillStyle = '#667788';
      c.fillRect(m - 2, 1, 4, 2);
      // 面罩
      c.fillStyle = isHuman ? '#ddb89a' : '#665544';
      c.fillRect(m - 2, 3, 4, 2);
      // 眼睛
      c.fillStyle = isHuman ? '#334' : '#cc4444';
      c.fillRect(m - 1, 3, 1, 1);
      c.fillRect(m + 1, 3, 1, 1);
      // 身体（铠甲）
      c.fillStyle = '#556677';
      c.fillRect(m - 4, 5, 8, 5);
      c.fillStyle = '#445566';
      c.fillRect(m - 3, 6, 6, 3);
      // 腰带
      c.fillStyle = '#885522';
      c.fillRect(m - 3, 10, 6, 1);
      // 腿
      c.fillStyle = '#445566';
      c.fillRect(m - 3, 11, 2, 4);
      c.fillRect(m + 1, 11, 2, 4);
      // 靴子
      c.fillStyle = '#334455';
      c.fillRect(m - 3, 14, 2, 2);
      c.fillRect(m + 1, 14, 2, 2);
      // 武器（右侧）
      c.fillStyle = '#aaa';
      c.fillRect(m + 4, 3, 1, 8);
      c.fillStyle = '#885522';
      c.fillRect(m + 3, 5, 3, 1);
      // 人形态光晕
      if (isHuman) {
        c.fillStyle = 'rgba(255, 220, 150, 0.15)';
        c.fillRect(0, 0, s, s);
      }
    });

    const drawX = x - ArtGenerator.SPRITE_SIZE / 2;
    const drawY = y - ArtGenerator.SPRITE_SIZE / 2;
    ctx.drawImage(sprite, drawX, drawY);
  }

  // ── 敌人精灵 ──

  static drawEnemy(ctx: CanvasRenderingContext2D, x: number, y: number, enemyType: string, isAlert: boolean): void {
    const key = `enemy-${enemyType}-${isAlert ? 'alert' : 'idle'}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      switch (enemyType) {
        case 'hollow-soldier':
        case 'hollow':
          // 头（枯萎）
          c.fillStyle = '#665544';
          c.fillRect(m - 2, 0, 4, 3);
          c.fillStyle = isAlert ? '#cc4444' : '#553322';
          c.fillRect(m - 1, 1, 1, 1);
          c.fillRect(m + 1, 1, 1, 1);
          // 身体（破烂衣服）
          c.fillStyle = '#554433';
          c.fillRect(m - 3, 3, 6, 5);
          // 腿
          c.fillStyle = '#443322';
          c.fillRect(m - 2, 8, 2, 4);
          c.fillRect(m + 1, 8, 2, 4);
          // 武器
          c.fillStyle = '#888';
          c.fillRect(m + 3, 2, 1, 6);
          break;
        case 'skeleton':
          // 骷髅
          c.fillStyle = '#ddccaa';
          c.fillRect(m - 2, 0, 4, 3);
          c.fillStyle = '#111';
          c.fillRect(m - 1, 1, 1, 1);
          c.fillRect(m + 1, 1, 1, 1);
          c.fillStyle = '#ccbb99';
          c.fillRect(m - 2, 3, 1, 5);
          c.fillRect(m + 2, 3, 1, 5);
          c.fillRect(m - 1, 3, 2, 5);
          c.fillStyle = '#bb9';
          c.fillRect(m - 2, 8, 2, 4);
          c.fillRect(m + 1, 8, 2, 4);
          break;
        case 'darkwraith':
          // 黑骑士
          c.fillStyle = '#222';
          c.fillRect(m - 3, 0, 6, 4);
          c.fillStyle = '#cc2222';
          c.fillRect(m - 1, 1, 1, 1);
          c.fillRect(m + 1, 1, 1, 1);
          c.fillStyle = '#1a1a1a';
          c.fillRect(m - 4, 4, 8, 6);
          c.fillStyle = '#333';
          c.fillRect(m - 3, 10, 2, 4);
          c.fillRect(m + 2, 10, 2, 4);
          c.fillStyle = '#555';
          c.fillRect(m + 4, 2, 1, 9);
          break;
        default:
          // 通用敌人
          c.fillStyle = '#775544';
          c.fillRect(m - 2, 0, 4, 3);
          c.fillStyle = isAlert ? '#cc4444' : '#442211';
          c.fillRect(m - 1, 1, 2, 1);
          c.fillStyle = '#664433';
          c.fillRect(m - 3, 3, 6, 5);
          c.fillStyle = '#553322';
          c.fillRect(m - 2, 8, 2, 4);
          c.fillRect(m + 1, 8, 2, 4);
          break;
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── Boss精灵 ──

  static drawBoss(ctx: CanvasRenderingContext2D, x: number, y: number, bossId: string, phase: number): void {
    const key = `boss-${bossId}-p${phase}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // Boss更大，用满16x16
      const colors: Record<string, string[]> = {
        'ash-judge': ['#884422', '#aa6633', '#cc8844'],
        'crystal-sage': ['#4466aa', '#6688cc', '#88aaff'],
        'cathedral-guardian': ['#443322', '#665544', '#886644'],
        'skeleton-lord': ['#ccbb99', '#eeddcc', '#ffffff'],
        'twin-princes': ['#8844aa', '#aa66cc', '#cc88ee'],
      };
      const cols = colors[bossId] || ['#884422', '#aa6633', '#cc8844'];
      const phaseColor = cols[Math.min(phase - 1, cols.length - 1)];

      // 头部
      c.fillStyle = phaseColor;
      c.fillRect(m - 3, 0, 6, 4);
      // 眼睛（阶段越高越亮）
      c.fillStyle = phase >= 3 ? '#ff4444' : phase >= 2 ? '#ffaa44' : '#ffcc88';
      c.fillRect(m - 2, 1, 1, 1);
      c.fillRect(m + 2, 1, 1, 1);
      // 身体（宽大）
      c.fillStyle = cols[0];
      c.fillRect(m - 5, 4, 10, 6);
      c.fillStyle = phaseColor;
      c.fillRect(m - 4, 5, 8, 4);
      // 肩甲
      c.fillStyle = '#444';
      c.fillRect(m - 6, 4, 2, 3);
      c.fillRect(m + 5, 4, 2, 3);
      // 腿
      c.fillStyle = cols[0];
      c.fillRect(m - 4, 10, 3, 4);
      c.fillRect(m + 2, 10, 3, 4);
      // 武器
      c.fillStyle = '#aaa';
      c.fillRect(m + 6, 1, 1, 10);
      c.fillStyle = '#888';
      c.fillRect(m + 5, 3, 3, 1);
      // 阶段光环
      if (phase >= 2) {
        c.fillStyle = `rgba(255, 100, 0, ${0.1 * phase})`;
        c.fillRect(0, 0, s, s);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── 篝火 ──

  static drawBonfire(ctx: CanvasRenderingContext2D, x: number, y: number, isActive: boolean): void {
    const key = `bonfire-${isActive ? 'active' : 'inactive'}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // 底座石头
      c.fillStyle = '#554433';
      c.fillRect(m - 4, 12, 8, 4);
      c.fillStyle = '#665544';
      c.fillRect(m - 3, 11, 6, 2);
      // 木柴
      c.fillStyle = '#553311';
      c.fillRect(m - 3, 8, 2, 4);
      c.fillRect(m + 1, 8, 2, 4);
      c.fillRect(m - 2, 9, 4, 1);
      if (isActive) {
        // 火焰
        c.fillStyle = '#ff6622';
        c.fillRect(m - 2, 3, 4, 5);
        c.fillStyle = '#ffaa44';
        c.fillRect(m - 1, 4, 2, 3);
        c.fillStyle = '#ffee88';
        c.fillRect(m, 5, 1, 2);
        // 光晕
        c.fillStyle = 'rgba(255, 150, 50, 0.2)';
        c.fillRect(m - 5, 1, 10, 10);
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── 物品掉落 ──

  static drawItemDrop(ctx: CanvasRenderingContext2D, x: number, y: number, itemType: string): void {
    const key = `item-${itemType}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      const colors: Record<string, string> = {
        weapon: '#aaa',
        armor: '#4488cc',
        ring: '#cc88ff',
        consumable: '#44cc44',
        soul: '#ffcc44',
        material: '#cc8844',
        key: '#cc44cc',
        humanity: '#ff88cc',
      };
      const col = colors[itemType] || '#ffcc44';
      // 发光小方块
      c.fillStyle = col;
      c.fillRect(m - 2, m - 2, 4, 4);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.fillRect(m - 1, m - 1, 2, 2);
      // 光晕
      c.fillStyle = col.replace(')', ', 0.15)').replace('rgb', 'rgba');
      c.fillRect(m - 4, m - 4, 8, 8);
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── NPC ──

  static drawNPC(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const key = 'npc';
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // 头
      c.fillStyle = '#ddb89a';
      c.fillRect(m - 2, 0, 4, 3);
      // 帽子
      c.fillStyle = '#885522';
      c.fillRect(m - 3, 0, 6, 1);
      c.fillRect(m - 2, -1, 4, 1);
      // 眼睛
      c.fillStyle = '#334';
      c.fillRect(m - 1, 1, 1, 1);
      c.fillRect(m + 1, 1, 1, 1);
      // 身体（长袍）
      c.fillStyle = '#664422';
      c.fillRect(m - 3, 3, 6, 7);
      c.fillStyle = '#775533';
      c.fillRect(m - 2, 4, 4, 5);
      // 腿
      c.fillStyle = '#553311';
      c.fillRect(m - 2, 10, 2, 4);
      c.fillRect(m + 1, 10, 2, 4);
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── 传送门 ──

  static drawPortal(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const key = 'portal';
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // 光环
      c.fillStyle = 'rgba(100, 150, 255, 0.3)';
      c.beginPath();
      c.arc(m, m, 7, 0, Math.PI * 2);
      c.fill();
      // 内圈
      c.fillStyle = 'rgba(150, 200, 255, 0.5)';
      c.beginPath();
      c.arc(m, m, 4, 0, Math.PI * 2);
      c.fill();
      // 核心
      c.fillStyle = '#aaccff';
      c.beginPath();
      c.arc(m, m, 2, 0, Math.PI * 2);
      c.fill();
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── 陷阱 ──

  static drawSpikeTrap(ctx: CanvasRenderingContext2D, x: number, y: number, isActive: boolean): void {
    const key = `spike-${isActive ? 'on' : 'off'}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const m = Math.floor(s / 2);
      // 地板
      c.fillStyle = '#444';
      c.fillRect(2, 10, 12, 6);
      if (isActive) {
        // 尖刺弹出
        c.fillStyle = '#888';
        for (let i = 0; i < 4; i++) {
          const sx = 3 + i * 3;
          c.fillRect(sx, 3, 2, 8);
          c.fillStyle = '#aaa';
          c.fillRect(sx, 1, 2, 3);
          c.fillStyle = '#888';
        }
      }
    });

    ctx.drawImage(sprite, x - ArtGenerator.SPRITE_SIZE / 2, y - ArtGenerator.SPRITE_SIZE / 2);
  }

  // ── Tilemap 瓦片 ──

  static drawTile(ctx: CanvasRenderingContext2D, x: number, y: number, tileType: number, tileSize: number): void {
    const key = `tile-${tileType}`;
    const sprite = ArtGenerator.getSprite(key, (c, s) => {
      const tileColors: Record<number, string> = {
        0: '#1a1510',   // 空地（深色地面）
        1: '#3a3530',   // 墙壁
        2: '#2a2520',   // 地板
        3: '#223322',   // 草地
        4: '#333344',   // 石板
        5: '#443322',   // 泥地
        6: '#334455',   // 水面
        7: '#554433',   // 木板
        8: '#2a2a2a',   // 深渊
        9: '#3a2a1a',   // 墓地
        10: '#333333',  // 城堡石
      };
      const col = tileColors[tileType] || '#222';
      c.fillStyle = col;
      c.fillRect(0, 0, s, s);

      // 添加纹理细节
      if (tileType === 1) {
        // 墙壁纹理（砖缝）
        c.fillStyle = 'rgba(0,0,0,0.15)';
        c.fillRect(0, 3, s, 1);
        c.fillRect(0, 7, s, 1);
        c.fillRect(0, 11, s, 1);
        c.fillRect(4, 0, 1, 4);
        c.fillRect(12, 0, 1, 4);
        c.fillRect(0, 4, 1, 4);
        c.fillRect(8, 4, 1, 4);
        c.fillRect(4, 8, 1, 4);
        c.fillRect(12, 8, 1, 4);
      } else if (tileType === 2 || tileType === 4) {
        // 地板/石板纹理
        c.fillStyle = 'rgba(255,255,255,0.03)';
        c.fillRect(0, 0, 8, 8);
        c.fillRect(8, 8, 8, 8);
      } else if (tileType === 3) {
        // 草地纹理
        c.fillStyle = 'rgba(50, 100, 30, 0.3)';
        c.fillRect(2, 2, 1, 2);
        c.fillRect(7, 5, 1, 2);
        c.fillRect(12, 3, 1, 2);
        c.fillRect(5, 10, 1, 2);
      } else if (tileType === 6) {
        // 水面波纹
        c.fillStyle = 'rgba(100, 150, 255, 0.15)';
        c.fillRect(0, 4, s, 1);
        c.fillRect(4, 8, s - 4, 1);
      }
    });

    // 如果 tileSize 不等于 SPRITE_SIZE，需要缩放
    if (tileSize !== ArtGenerator.SPRITE_SIZE) {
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
