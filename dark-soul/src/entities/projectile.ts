import { Entity } from './entity';
import { Enemy } from './enemy';
import type { Player } from './player';
import type { Camera } from '../core/camera';
import type { GameEngine } from '../core/engine';
import type { Vector2, DamageType } from '../types';
import { vec2Normalize, vec2Sub } from '../utils/math';

export interface ProjectileConfig {
  position: Vector2;
  direction: Vector2;
  speed: number;
  damage: number;
  damageType: DamageType;
  lifetime: number; // ms
  owner: 'player' | 'enemy';
  /** 追踪强度 (0 = 直线, 1 = 强追踪) */
  homingStrength?: number;
  /** 追踪目标 */
  homingTarget?: Entity;
  /** 视觉颜色 */
  color?: string;
  /** 半径 */
  radius?: number;
}

/** 投射物实体 — 法术弹/箭矢等飞行伤害源 */
export class Projectile extends Entity {
  damage: number;
  damageType: DamageType;
  owner: 'player' | 'enemy';
  lifetime: number;
  maxLifetime: number;
  speed: number;
  direction: Vector2;
  homingStrength: number;
  homingTarget: Entity | null;
  color: string;
  radius: number;

  private trailParticles: Array<{ x: number; y: number; life: number }> = [];

  constructor(config: ProjectileConfig) {
    super(config.position);
    this.direction = vec2Normalize({ ...config.direction });
    this.speed = config.speed;
    this.damage = config.damage;
    this.damageType = config.damageType;
    this.owner = config.owner;
    this.lifetime = config.lifetime;
    this.maxLifetime = config.lifetime;
    this.homingStrength = config.homingStrength ?? 0;
    this.homingTarget = config.homingTarget ?? null;
    this.color = config.color ?? '#88aaff';
    this.radius = config.radius ?? 6;

    this.collisionLayer = config.owner === 'player' ? 'player-attack' : 'enemy-attack';
    this.bounds = { x: 0, y: 0, width: this.radius * 2, height: this.radius * 2 };
    this.active = true;
  }

  update(deltaTime: number): void {
    super.update(deltaTime);

    this.lifetime -= deltaTime;
    if (this.lifetime <= 0) {
      this.active = false;
      return;
    }

    // 追踪逻辑
    if (this.homingStrength > 0 && this.homingTarget && this.homingTarget.active && !this.homingTarget.isDead()) {
      const toTarget = vec2Normalize(vec2Sub(this.homingTarget.position, this.position));
      const lerp = this.homingStrength * deltaTime / 1000;
      this.direction.x += (toTarget.x - this.direction.x) * lerp;
      this.direction.y += (toTarget.y - this.direction.y) * lerp;
      this.direction = vec2Normalize(this.direction);
    }

    // 移动
    const dt = deltaTime / 1000;
    this.position.x += this.direction.x * this.speed * dt;
    this.position.y += this.direction.y * this.speed * dt;

    // 轨迹粒子
    if (this.trailParticles.length < 10) {
      this.trailParticles.push({ x: this.position.x, y: this.position.y, life: 200 });
    }
    for (const p of this.trailParticles) {
      p.life -= deltaTime;
    }
    this.trailParticles = this.trailParticles.filter(p => p.life > 0);

    // 碰撞检测
    this.checkCollision();
  }

  private checkCollision(): void {
    if (!this.engine) return;

    if (this.owner === 'player') {
      // 玩家投射物命中敌人
      for (const entity of this.engine.entities) {
        if (!(entity instanceof Enemy)) continue; // 需要运行时检查
        if (!entity.active || entity.isDead()) continue;

        if (this.distanceTo(entity) < this.radius + entity.bounds.width / 2) {
          entity.takeDamage(this.damage);
          this.active = false;
          return;
        }
      }
    } else {
      // 敌人投射物命中玩家
      const player = this.engine.getPlayer() as Player | null;
      if (player && player.active && !player.isDead()) {
        if (this.distanceTo(player) < this.radius + player.bounds.width / 2) {
          player.takeDamage(this.damage);
          this.active = false;
          return;
        }
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);

    // 轨迹
    for (const p of this.trailParticles) {
      const ps = camera.worldToScreen(p);
      const alpha = p.life / 200;
      ctx.fillStyle = this.color;
      ctx.globalAlpha = alpha * 0.3;
      ctx.beginPath();
      ctx.arc(ps.x, ps.y, this.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 主体发光
    const gradient = ctx.createRadialGradient(screen.x, screen.y, 0, screen.x, screen.y, this.radius * 2);
    gradient.addColorStop(0, this.color);
    gradient.addColorStop(0.5, this.color + '88');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, this.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // 核心
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, this.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // 魔法类型特殊颜色
    if (this.damageType === 'magic') {
      ctx.fillStyle = '#cc88ff';
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.damageType === 'fire') {
      ctx.fillStyle = '#ff6622';
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
