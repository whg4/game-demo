import { Entity } from './entity';
import type { Vector2 } from '../types';
import type { GameEngine } from '../core/engine';

/**
 * 暗墙实体 - 看似普通墙壁，被攻击后消失揭示隐藏区域。
 * 可选掉落物品作为奖励。
 */
export class HiddenWall extends Entity {
  wallId: string;
  isRevealed: boolean = false;
  hitPoints: number = 3; // 需要攻击几次才消失
  private flashTimer: number = 0;

  /** 揭示后掉落的物品 */
  lootDrop: { itemId: string; quantity: number } | null = null;

  constructor(position: Vector2, wallId: string, hitPoints: number = 3) {
    super(position);
    this.wallId = wallId;
    this.hitPoints = hitPoints;
    this.collisionLayer = 'wall';
    this.bounds = { x: -16, y: -16, width: 32, height: 32 };
  }

  /** 被攻击时调用 */
  hit(engine: GameEngine): void {
    if (this.isRevealed) return;
    this.hitPoints--;
    this.flashTimer = 200;

    if (this.hitPoints <= 0) {
      this.reveal(engine);
    }
  }

  private reveal(engine: GameEngine): void {
    this.isRevealed = true;
    this.active = false;

    engine.audio.playSFX('bonfire');
    engine.screenHints.show('发现了隐藏区域！', '#ffcc44');
    engine.camera.shake(5, 200);

    // 掉落物品
    if (this.lootDrop) {
      const { ItemDrop } = require('./item-drop');
      const drop = new ItemDrop(
        { x: this.position.x, y: this.position.y },
        this.lootDrop.itemId,
        this.lootDrop.quantity
      );
      engine.addEntity(drop);
    }
  }

  /** 从存档恢复状态 */
  setRevealedState(revealed: boolean): void {
    if (revealed) {
      this.isRevealed = true;
      this.active = false;
    }
  }

  update(dt: number): void {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (this.isRevealed) return;

    const screen = camera.worldToScreen(this.position);

    // 绘制为普通墙壁外观（略带不同色调暗示）
    if (this.flashTimer > 0) {
      // 被击中闪光
      ctx.fillStyle = '#aa8844';
    } else {
      // 正常墙壁颜色（略暗，暗示）
      ctx.fillStyle = '#3a3530';
    }
    ctx.fillRect(screen.x - 16, screen.y - 16, 32, 32);

    // 细微的裂缝纹理（聪明的玩家能发现）
    ctx.strokeStyle = 'rgba(80, 70, 60, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(screen.x - 8, screen.y - 16);
    ctx.lineTo(screen.x - 5, screen.y + 16);
    ctx.moveTo(screen.x + 6, screen.y - 16);
    ctx.lineTo(screen.x + 10, screen.y + 16);
    ctx.stroke();
  }
}
