import type { Vector2 } from '../types';
import type { Camera } from '../core/camera';
import type { GameEngine } from '../core/engine';
import { rectOverlaps } from '../utils/math';

export type TrapType = 'spike' | 'arrow';

export interface TrapConfig {
  type: TrapType;
  position: Vector2;
  triggerArea: { x: number; y: number; width: number; height: number };
  damage: number;
  cooldown: number;
  warningTime: number;
}

/** 陷阱实体 — 尖刺/箭矢等环境伤害源，玩家进入范围时触发 */
export class Trap {
  config: TrapConfig;
  isActive: boolean = false;
  isTriggered: boolean = false;
  private cooldownTimer: number = 0;
  private warningTimer: number = 0;
  private activeTimer: number = 0;
  private activeDuration: number = 500;

  // 箭矢
  private arrowPosition: Vector2 | null = null;
  private arrowVelocity: Vector2 | null = null;
  private arrowLife: number = 0;

  constructor(config: TrapConfig) {
    this.config = config;
  }

  update(deltaTime: number, engine: GameEngine): void {
    const player = engine.getPlayer();
    if (!player || player.isDead()) return;

    // 冷却中
    if (this.cooldownTimer > 0) {
      this.cooldownTimer -= deltaTime;
      return;
    }

    const playerBounds = player.getWorldBounds();
    const triggerBounds = {
      x: this.config.triggerArea.x,
      y: this.config.triggerArea.y,
      width: this.config.triggerArea.width,
      height: this.config.triggerArea.height,
    };

    if (!this.isTriggered && rectOverlaps(playerBounds, triggerBounds)) {
      this.isTriggered = true;
      this.warningTimer = this.config.warningTime;
    }

    if (this.isTriggered) {
      // 警告阶段
      if (this.warningTimer > 0) {
        this.warningTimer -= deltaTime;
        return;
      }

      // 激活陷阱
      if (!this.isActive) {
        this.isActive = true;
        this.activeTimer = this.activeDuration;
        engine.audio.playSFX('trap');

        if (this.config.type === 'arrow') {
          // 发射箭矢
          this.arrowPosition = { ...this.config.position };
          const dir = {
            x: player.position.x - this.config.position.x,
            y: player.position.y - this.config.position.y,
          };
          const len = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
          this.arrowVelocity = { x: (dir.x / len) * 300, y: (dir.y / len) * 300 };
          this.arrowLife = 2000;
        }
      }

      // 尖刺伤害检测
      if (this.config.type === 'spike' && this.isActive) {
        this.activeTimer -= deltaTime;
        if (rectOverlaps(playerBounds, this.config.triggerArea)) {
          player.takeDamage(this.config.damage);
        }
        if (this.activeTimer <= 0) {
          this.reset();
        }
      }

      // 箭矢更新
      if (this.config.type === 'arrow' && this.arrowPosition && this.arrowVelocity) {
        const dt = deltaTime / 1000;
        this.arrowPosition.x += this.arrowVelocity.x * dt;
        this.arrowPosition.y += this.arrowVelocity.y * dt;
        this.arrowLife -= deltaTime;

        // 箭矢碰撞检测
        const arrowBounds = {
          x: this.arrowPosition.x - 4,
          y: this.arrowPosition.y - 4,
          width: 8,
          height: 8,
        };
        if (rectOverlaps(playerBounds, arrowBounds)) {
          player.takeDamage(this.config.damage);
          this.reset();
        }

        if (this.arrowLife <= 0) {
          this.reset();
        }
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const screen = camera.worldToScreen(this.config.position);

    // 警告闪烁
    if (this.isTriggered && this.warningTimer > 0 && !this.isActive) {
      const flash = Math.sin(Date.now() / 80) > 0;
      if (flash) {
        ctx.fillStyle = 'rgba(255,0,0,0.3)';
        ctx.fillRect(
          this.config.triggerArea.x - camera.position.x,
          this.config.triggerArea.y - camera.position.y,
          this.config.triggerArea.width,
          this.config.triggerArea.height
        );
      }
    }

    // 尖刺渲染
    if (this.config.type === 'spike') {
      if (this.isActive) {
        // 弹出的尖刺
        ctx.fillStyle = '#888';
        for (let i = 0; i < 3; i++) {
          const sx = screen.x - 8 + i * 10;
          ctx.beginPath();
          ctx.moveTo(sx, screen.y + 6);
          ctx.lineTo(sx + 4, screen.y - 8);
          ctx.lineTo(sx + 8, screen.y + 6);
          ctx.fill();
        }
      } else {
        // 未激活的小孔
        ctx.fillStyle = '#222';
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(screen.x - 6 + i * 10, screen.y, 4, 2);
        }
      }
    }

    // 箭矢渲染
    if (this.config.type === 'arrow' && this.arrowPosition) {
      const arrowScreen = camera.worldToScreen(this.arrowPosition);
      ctx.fillStyle = '#aa8844';
      ctx.save();
      ctx.translate(arrowScreen.x, arrowScreen.y);
      if (this.arrowVelocity) {
        ctx.rotate(Math.atan2(this.arrowVelocity.y, this.arrowVelocity.x));
      }
      ctx.fillRect(-6, -1, 12, 2);
      // 箭头
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(10, 0);
      ctx.lineTo(6, 3);
      ctx.fill();
      ctx.restore();
    }
  }

  private reset(): void {
    this.isTriggered = false;
    this.isActive = false;
    this.cooldownTimer = this.config.cooldown;
    this.arrowPosition = null;
    this.arrowVelocity = null;
  }
}
