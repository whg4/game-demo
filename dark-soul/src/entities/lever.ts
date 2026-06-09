import { Entity } from './entity';
import type { Vector2 } from '../types';
import type { GameEngine } from '../core/engine';

/**
 * 拉杆实体 - 交互后打开对应的捷径门。
 * 玩家靠近后按 E 键激活，激活后永久保持。
 */
export class Lever extends Entity {
  leverId: string;
  targetGateId: string;
  isActivated: boolean = false;
  interactRange: number = 40;

  constructor(position: Vector2, leverId: string, targetGateId: string) {
    super(position);
    this.leverId = leverId;
    this.targetGateId = targetGateId;
    this.collisionLayer = 'trigger';
    this.bounds = { x: -8, y: -8, width: 16, height: 16 };
  }

  checkPlayerProximity(player: Entity): boolean {
    return this.distanceTo(player) < this.interactRange;
  }

  activate(engine: GameEngine): void {
    if (this.isActivated) return;
    this.isActivated = true;

    // 找到对应的门并打开
    for (const entity of engine.entities) {
      if (entity instanceof Gate && entity.gateId === this.targetGateId) {
        entity.open();
        break;
      }
    }

    engine.audio.playSFX('bonfire');
    engine.screenHints.show('拉杆已启动，捷径已开启', '#88cc44');
  }

  update(_dt: number): void {
    // 拉杆无需每帧更新
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    const screen = camera.worldToScreen(this.position);

    // 拉杆底座
    ctx.fillStyle = '#665544';
    ctx.fillRect(screen.x - 6, screen.y - 8, 12, 16);

    // 拉杆手柄
    if (this.isActivated) {
      ctx.fillStyle = '#44cc44';
      ctx.fillRect(screen.x - 2, screen.y - 16, 4, 12);
      // 激活光效
      ctx.fillStyle = 'rgba(68, 204, 68, 0.3)';
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#aa8844';
      ctx.fillRect(screen.x - 2, screen.y - 4, 4, 12);
    }
  }
}

/**
 * 捷径门实体 - 被拉杆打开的障碍物。
 * 关闭时阻挡通行，打开后消失。
 */
export class Gate extends Entity {
  gateId: string;
  isOpen: boolean = false;

  constructor(position: Vector2, gateId: string) {
    super(position);
    this.gateId = gateId;
    this.collisionLayer = 'wall';
    this.bounds = { x: -16, y: -16, width: 32, height: 32 };
  }

  open(): void {
    this.isOpen = true;
    this.active = false;
  }

  /** 从存档恢复状态 */
  setOpenState(open: boolean): void {
    if (open) {
      this.isOpen = true;
      this.active = false;
    }
  }

  update(_dt: number): void {}

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (this.isOpen) return;

    const screen = camera.worldToScreen(this.position);

    // 铁门
    ctx.fillStyle = '#444';
    ctx.fillRect(screen.x - 14, screen.y - 14, 28, 28);

    // 铁栏杆纹理
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    for (let i = -10; i <= 10; i += 7) {
      ctx.beginPath();
      ctx.moveTo(screen.x + i, screen.y - 14);
      ctx.lineTo(screen.x + i, screen.y + 14);
      ctx.stroke();
    }
    for (let j = -10; j <= 10; j += 7) {
      ctx.beginPath();
      ctx.moveTo(screen.x - 14, screen.y + j);
      ctx.lineTo(screen.x + 14, screen.y + j);
      ctx.stroke();
    }

    // 锁头
    ctx.fillStyle = '#cc8822';
    ctx.fillRect(screen.x - 4, screen.y - 4, 8, 8);
  }
}
