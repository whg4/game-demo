import type { Vector2, Rect, Direction, EntityState, CollisionLayer } from '../types';
import type { GameEngine } from '../core/engine';
import type { Camera } from '../core/camera';
import { vec2Distance, vec2Normalize, vec2Sub } from '../utils/math';

let nextEntityId = 0;

/**
 * 游戏实体基类 - 所有游戏对象（玩家、敌人、NPC、物品等）的抽象基类。
 * 提供位置、碰撞、动画、生命值等基础功能。
 */
export abstract class Entity {
  /** 唯一标识符 */
  id: string;
  /** 世界坐标位置 */
  position: Vector2;
  /** 速度向量 */
  velocity: Vector2 = { x: 0, y: 0 };
  /** 当前朝向（8方向） */
  facing: Direction = 'down';
  /** 当前状态 */
  state: EntityState = 'idle';
  /** 是否激活（false 时不更新不渲染） */
  active: boolean = true;

  // 碰撞体
  collisionLayer: CollisionLayer = 'wall';
  bounds: Rect = { x: 0, y: 0, width: 32, height: 32 };

  // 精灵
  spriteSheet: HTMLImageElement | null = null;
  frameWidth: number = 32;
  frameHeight: number = 32;
  currentFrame: number = 0;
  animationTimer: number = 0;
  animationSpeed: number = 150;
  private currentAnimation: string = '';
  private animationFrames: number = 1;

  // 生命值
  hp: number = 100;
  maxHP: number = 100;
  isInvincible: boolean = false;
  invincibleTimer: number = 0;

  // 引擎引用（由引擎注入）
  engine!: GameEngine;

  onCollision?: (other: Entity) => void;

  /** @param position 初始世界坐标 */
  constructor(position: Vector2) {
    this.id = `entity_${nextEntityId++}`;
    this.position = { ...position };
  }

  /** 每帧更新：无敌帧计时 + 动画帧推进 */
  update(deltaTime: number): void {
    this.updateInvincibility(deltaTime);
    this.updateAnimation(deltaTime);
  }

  /** 渲染实体精灵或占位矩形，子类可覆写 */
  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);

    if (this.spriteSheet) {
      // 精灵图渲染（子类可覆写更复杂的动画逻辑）
      const row = this.getDirectionRow();
      ctx.drawImage(
        this.spriteSheet,
        this.currentFrame * this.frameWidth, row * this.frameHeight,
        this.frameWidth, this.frameHeight,
        screen.x - this.frameWidth / 2, screen.y - this.frameHeight / 2,
        this.frameWidth, this.frameHeight
      );
    } else {
      // 无精灵时绘制占位矩形
      ctx.fillStyle = this.getPlaceholderColor();
      ctx.fillRect(
        screen.x - this.bounds.width / 2,
        screen.y - this.bounds.height / 2,
        this.bounds.width,
        this.bounds.height
      );
    }

    // 受击闪烁
    if (this.isInvincible && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }
  }

  protected getPlaceholderColor(): string {
    return '#888';
  }

  protected getDirectionRow(): number {
    const dirMap: Record<Direction, number> = {
      down: 0, 'down-left': 0, 'down-right': 0,
      left: 1, right: 1,
      up: 2, 'up-left': 2, 'up-right': 2,
    };
    return dirMap[this.facing] ?? 0;
  }

  /** 沿指定方向移动 @param speed 像素/秒 */
  move(direction: Vector2, speed: number, deltaTime: number): void {
    const normalized = vec2Normalize(direction);
    const dt = deltaTime / 1000;
    this.position.x += normalized.x * speed * dt;
    this.position.y += normalized.y * speed * dt;
  }

  /**
   * 对目标造成伤害
   * @param amount - 伤害值
   * @param source - 伤害来源实体
   */
  takeDamage(amount: number, _source?: Entity): void {
    if (this.isInvincible) return;
    const finalDamage = Math.max(1, amount);
    this.hp = Math.max(0, this.hp - finalDamage);
    if (this.hp <= 0) {
      this.die();
    }
  }

  /** 恢复生命值 */
  heal(amount: number): void {
    this.hp = Math.min(this.maxHP, this.hp + amount);
  }

  /** 实体死亡处理 */
  die(): void {
    this.active = false;
    this.state = 'dead';
  }

  /** 是否已死亡 */
  isDead(): boolean {
    return this.hp <= 0 || this.state === 'dead';
  }

  protected updateAnimation(deltaTime: number): void {
    this.animationTimer += deltaTime;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer -= this.animationSpeed;
      this.currentFrame = (this.currentFrame + 1) % Math.max(1, this.animationFrames);
    }
  }

  protected setAnimation(name: string, frames: number = 1): void {
    if (this.currentAnimation !== name) {
      this.currentAnimation = name;
      this.animationFrames = frames;
      this.currentFrame = 0;
      this.animationTimer = 0;
    }
  }

  private updateInvincibility(deltaTime: number): void {
    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= deltaTime;
      if (this.invincibleTimer <= 0) {
        this.isInvincible = false;
      }
    }
  }

  /** 获取世界坐标系下的碰撞包围盒 */
  getWorldBounds(): Rect {
    return {
      x: this.position.x - this.bounds.width / 2 + this.bounds.x,
      y: this.position.y - this.bounds.height / 2 + this.bounds.y,
      width: this.bounds.width,
      height: this.bounds.height,
    };
  }

  /** 到另一个实体的欧氏距离 */
  distanceTo(other: Entity): number {
    return vec2Distance(this.position, other.position);
  }

  /** 指向另一个实体的归一化方向向量 */
  directionTo(other: Entity): Vector2 {
    return vec2Normalize(vec2Sub(other.position, this.position));
  }

  /** 指向另一个实体的弧度角度 */
  angleTo(other: Entity): number {
    const dir = this.directionTo(other);
    return Math.atan2(dir.y, dir.x);
  }
}
