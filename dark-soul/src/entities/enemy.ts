import { Entity } from './entity';
import { Player } from './player';
import type { EnemyData, AIState, Vector2 } from '../types';
import { vec2Normalize, vec2Sub } from '../utils/math';
import { chance } from '../utils/random';
import { ArtGenerator } from '../effects/art-generator';

/**
 * 标准敌人类 — 实现 4 状态 AI（巡逻/警戒/战斗/撤退）、攻击、格挡、接触伤害和掉落。
 */
export class Enemy extends Entity {
  /** 敌人基础数据（来自 enemies.json） */
  enemyData: EnemyData;

  // AI
  /** 当前 AI 状态 */
  aiState: AIState = 'patrol';
  protected target: Entity | null = null;
  private patrolPoints: Vector2[];
  private currentPatrolIndex: number = 0;
  private waitTimer: number = 0;
  private alertTimer: number = 0;
  private alertDuration: number = 1000;

  // 战斗
  /** 是否正在攻击 */
  isAttacking: boolean = false;
  protected attackCooldownTimer: number = 0;
  private attackTimer: number = 0;
  /** 是否可以格挡（精英/Boss 类敌人） */
  canBlock: boolean = false;
  /** 是否正在格挡（受到伤害时减伤 70%） */
  isBlocking: boolean = false;

  // 配置
  private detectionRange: number;
  protected attackRange: number;
  protected attackCooldown: number;
  private attackDelay: number;
  protected moveSpeed: number;

  // 掉落与奖励
  /** 掉落物品列表（itemId + 掉落概率） */
  drops: Array<{ itemId: string; chance: number }>;
  /** 击杀奖励灵魂数 */
  soulsReward: number;

  // 接触伤害
  private contactDamageTimer: number = 0;
  private contactDamageCooldown: number = 1000;

  /**
   * @param position 初始位置
   * @param data 敌人数据（来自 enemies.json）
   * @param patrolPoints 巡逻路径点，默认为出生位置
   */
  constructor(position: Vector2, data: EnemyData, patrolPoints?: Vector2[]) {
    super(position);
    this.enemyData = data;
    this.collisionLayer = 'enemy';
    this.bounds = { x: 0, y: 0, width: 24, height: 24 };

    this.maxHP = data.baseHP;
    this.hp = data.baseHP;
    this.detectionRange = data.detectionRange;
    this.attackRange = data.attackRange;
    this.attackCooldown = data.attackCooldown;
    this.attackDelay = data.attackDelay;
    this.moveSpeed = data.speed;
    this.drops = data.drops;
    this.soulsReward = data.soulsReward;
    this.canBlock = data.category !== 'small';
    this.patrolPoints = patrolPoints ?? [{ ...position }];
  }

  /** 每帧更新：AI 状态机 + 攻击冷却 */
  update(deltaTime: number): void {
    super.update(deltaTime);
    if (this.isDead()) return;

    this.updateAI(deltaTime);
    this.updateAttackCooldown(deltaTime);
  }

  /** 渲染敌人精灵、攻击范围和血条 */
  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);

    // 受击闪烁
    if (this.isInvincible && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // 程序化像素精灵
    ArtGenerator.drawEnemy(ctx, screen.x, screen.y, this.enemyData.id, this.aiState === 'combat');

    // 攻击范围指示
    if (this.isAttacking) {
      ctx.strokeStyle = 'rgba(255,80,80,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const dir = this.target ? this.directionTo(this.target) : { x: 0, y: 1 };
      ctx.arc(
        screen.x + dir.x * this.attackRange,
        screen.y + dir.y * this.attackRange,
        10, 0, Math.PI * 2
      );
      ctx.stroke();
    }

    // 血条
    if (this.hp < this.maxHP) {
      const barWidth = 30;
      const barHeight = 3;
      const barX = screen.x - barWidth / 2;
      const barY = screen.y - this.bounds.height / 2 - 6;
      ctx.fillStyle = '#333';
      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = '#c00';
      ctx.fillRect(barX, barY, barWidth * (this.hp / this.maxHP), barHeight);
    }

    ctx.globalAlpha = 1;
  }

  protected getPlaceholderColor(): string {
    switch (this.enemyData.category) {
      case 'small': return '#cc4444';
      case 'elite': return '#cc8800';
      case 'boss': return '#cc0000';
      default: return '#cc4444';
    }
  }

  // ── AI 状态机 ──

  private updateAI(deltaTime: number): void {
    switch (this.aiState) {
      case 'patrol':
        this.doPatrol(deltaTime);
        break;
      case 'alert':
        this.doAlert(deltaTime);
        break;
      case 'combat':
        this.doCombat(deltaTime);
        break;
      case 'retreat':
        this.doRetreat(deltaTime);
        break;
    }
    this.detectPlayer();
  }

  private doPatrol(deltaTime: number): void {
    if (this.patrolPoints.length === 0) return;

    const target = this.patrolPoints[this.currentPatrolIndex];
    const dx = target.x - this.position.x;
    const dy = target.y - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 5) {
      this.waitTimer -= deltaTime;
      if (this.waitTimer <= 0) {
        this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
        this.waitTimer = 2000 + Math.random() * 3000;
      }
      this.state = 'idle';
    } else {
      const dir = vec2Normalize({ x: dx, y: dy });
      this.move(dir, this.moveSpeed * 0.5, deltaTime);
      this.updateFacingFromVector(dir);
      this.state = 'walking';
    }
  }

  private doAlert(deltaTime: number): void {
    this.alertTimer -= deltaTime;
    if (this.target) {
      this.updateFacingFromVector(this.directionTo(this.target));
    }
    this.state = 'idle';
    if (this.alertTimer <= 0) {
      this.aiState = 'combat';
    }
  }

  private doCombat(deltaTime: number): void {
    if (!this.target || this.target.isDead()) {
      this.aiState = 'retreat';
      return;
    }

    const dist = this.distanceTo(this.target);

    if (dist > this.detectionRange * 1.5) {
      this.aiState = 'retreat';
      return;
    }

    if (dist <= this.attackRange) {
      this.state = 'idle';
      this.updateFacingFromVector(this.directionTo(this.target));

      // 攻击判定
      if (this.attackCooldownTimer <= 0 && !this.isAttacking) {
        if (chance(0.7)) {
          this.performAttack();
        }
      }

      // 格挡判定
      if (this.canBlock && this.target instanceof Entity) {
        const target = this.target as any;
        if (target.isAttacking && chance(0.3)) {
          this.performBlock();
        }
      }
    } else {
      // 追击
      const dir = this.directionTo(this.target);
      this.move(dir, this.moveSpeed, deltaTime);
      this.updateFacingFromVector(dir);
      this.state = 'walking';
    }
  }

  private doRetreat(deltaTime: number): void {
    if (this.target) {
      const dir = vec2Normalize(vec2Sub(this.position, this.target.position));
      this.move(dir, this.moveSpeed * 0.5, deltaTime);
      this.updateFacingFromVector(dir);
    }

    const dist = this.target ? this.distanceTo(this.target) : Infinity;
    if (dist > this.detectionRange * 1.5 || !this.target) {
      this.aiState = 'patrol';
      this.target = null;
    }
    this.state = 'walking';
  }

  private detectPlayer(): void {
    const player = this.engine?.getPlayer();
    if (!player || player.isDead()) return;

    const dist = this.distanceTo(player);

    if (dist < this.detectionRange && this.aiState === 'patrol') {
      this.aiState = 'alert';
      this.target = player;
      this.alertTimer = this.alertDuration;
    }
  }

  // ── 攻击 ──

  /** 执行攻击：延迟后判定伤害，支持弹反检测 */
  performAttack(): void {
    this.isAttacking = true;
    this.attackTimer = this.attackDelay;
    this.attackCooldownTimer = this.attackCooldown;
    this.state = 'attacking';

    const damage = this.enemyData.damage;

    setTimeout(() => {
      if (!this.target || this.target.isDead()) {
        this.isAttacking = false;
        if (this.state === 'attacking') this.state = 'idle';
        return;
      }

      if (this.distanceTo(this.target) <= this.attackRange * 1.2) {
        // 弹反判定
        if (this.target instanceof Player && this.target.isParryWindow()) {
          // 被弹反！攻击者进入硬直
          this.isAttacking = false;
          this.state = 'hurt';
          this.attackCooldownTimer = 2000; // 额外硬直
          return;
        }

        this.target.takeDamage(damage, this);
      }
      this.isAttacking = false;
      if (this.state === 'attacking') this.state = 'idle';
    }, this.attackDelay);
  }

  /** 检测接触伤害：靠近玩家时造成 30% 攻击力伤害，有冷却 */
  checkContactDamage(player: Player, deltaTime: number): void {
    if (this.isDead() || !this.active) return;
    if (this.contactDamageTimer > 0) {
      this.contactDamageTimer -= deltaTime;
      return;
    }
    if (this.distanceTo(player) < 20) {
      player.takeDamage(Math.floor(this.enemyData.damage * 0.3), this);
      this.contactDamageTimer = this.contactDamageCooldown;
    }
  }

  /** 根据掉落概率随机生成掉落物列表 */
  rollDrops(): Array<{ itemId: string; quantity: number }> {
    const result: Array<{ itemId: string; quantity: number }> = [];
    for (const drop of this.drops) {
      if (Math.random() < drop.chance) {
        result.push({ itemId: drop.itemId, quantity: 1 });
      }
    }
    return result;
  }

  /** 进入格挡状态（800ms），期间受伤减 70% */
  performBlock(): void {
    this.isBlocking = true;
    setTimeout(() => {
      this.isBlocking = false;
    }, 800);
  }

  private updateAttackCooldown(deltaTime: number): void {
    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer -= deltaTime;
    }
  }

  /** 受到伤害：格挡减伤 70%，被击后进入战斗状态 */
  takeDamage(amount: number, source?: Entity): void {
    if (this.isInvincible || this.isDead()) return;

    let finalDamage = amount;
    if (this.isBlocking) {
      finalDamage = Math.floor(amount * 0.3);
    }

    this.hp = Math.max(0, this.hp - finalDamage);

    // 被击中硬直
    this.isInvincible = true;
    this.invincibleTimer = 200;

    if (this.hp <= 0) {
      this.die();
    } else {
      // 被攻击后进入战斗
      if (source && this.aiState === 'patrol') {
        this.aiState = 'combat';
        this.target = source;
      }
    }
  }

  /** 死亡：设为非活动状态，掉落由外部系统处理 */
  die(): void {
    this.state = 'dead';
    this.active = false;
    // 掉落逻辑由外部系统处理
  }

  protected updateFacingFromVector(dir: Vector2): void {
    const angle = Math.atan2(dir.y, dir.x);
    const deg = ((angle * 180) / Math.PI + 360) % 360;

    if (deg >= 337.5 || deg < 22.5) this.facing = 'right';
    else if (deg < 67.5) this.facing = 'down-right';
    else if (deg < 112.5) this.facing = 'down';
    else if (deg < 157.5) this.facing = 'down-left';
    else if (deg < 202.5) this.facing = 'left';
    else if (deg < 247.5) this.facing = 'up-left';
    else if (deg < 292.5) this.facing = 'up';
    else this.facing = 'up-right';
  }
}
