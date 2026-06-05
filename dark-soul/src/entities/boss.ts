import { Enemy } from './enemy';
import type { EnemyData, BossPhase, Vector2 } from '../types';
import type { Entity as IEntity } from './entity';
import type { GameEngine } from '../core/engine';
import { vec2Normalize, vec2Sub, vec2FromAngle } from '../utils/math';
import { chance } from '../utils/random';

interface BossAbility {
  name: string;
  cooldown: number;
  damage: number;
  range: number;
  execute: (boss: Boss, target: IEntity) => void;
}

export class Boss extends Enemy {
  bossId: string;
  currentPhase: BossPhase = 1;
  private phaseThresholds: number[] = [1.0, 0.5, 0.25];
  isTransitioning: boolean = false;
  private transitionTimer: number = 0;
  private transitionDuration: number = 1500;

  // 阶段技能
  private abilities: BossAbility[] = [];
  private abilityCooldowns: Map<string, number> = new Map();

  // 阶段加成
  private phaseDamageMultiplier: number = 1;
  private phaseSpeedMultiplier: number = 1;

  // Boss特效
  private auraParticles: Array<{
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; size: number; color: string;
  }> = [];

  constructor(position: Vector2, data: EnemyData, bossId: string, patrolPoints?: Vector2[]) {
    super(position, data, patrolPoints);
    this.bossId = bossId;
    this.bounds = { x: 0, y: 0, width: 40, height: 40 };
    this.canBlock = true;
    this.abilities = this.getPhase1Abilities();
  }

  update(deltaTime: number): void {
    if (this.isDead()) return;

    if (this.isTransitioning) {
      this.updateTransition(deltaTime);
      return;
    }

    // 检测阶段转换
    this.checkPhaseTransition();

    // 更新技能冷却
    for (const [key, cd] of this.abilityCooldowns) {
      if (cd > 0) this.abilityCooldowns.set(key, cd - deltaTime);
    }

    // 更新光环粒子
    this.updateAuraParticles(deltaTime);

    // 使用Boss特定战斗逻辑
    this.doBossCombat(deltaTime);
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);

    // 光环粒子
    for (const p of this.auraParticles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha * 0.7;
      ctx.fillStyle = p.color;
      ctx.fillRect(screen.x + p.x - p.size / 2, screen.y + p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 受击闪烁
    if (this.isInvincible && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // Boss身体（更大的占位矩形）
    ctx.fillStyle = this.getPhaseColor();
    ctx.fillRect(
      screen.x - this.bounds.width / 2,
      screen.y - this.bounds.height / 2,
      this.bounds.width,
      this.bounds.height
    );

    // 阶段光环
    const auraColor = this.currentPhase === 1 ? 'rgba(100,50,0,0.1)'
      : this.currentPhase === 2 ? 'rgba(200,80,0,0.15)'
      : 'rgba(255,30,0,0.2)';
    const gradient = ctx.createRadialGradient(screen.x, screen.y, 0, screen.x, screen.y, 50);
    gradient.addColorStop(0, auraColor);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(screen.x - 50, screen.y - 50, 100, 100);

    // Boss名字
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cc8822';
    ctx.fillText(this.enemyData.name, screen.x, screen.y - this.bounds.height / 2 - 12);

    // 阶段转换特效
    if (this.isTransitioning) {
      const flash = Math.sin(Date.now() / 50) * 0.3 + 0.5;
      ctx.strokeStyle = `rgba(255,100,0,${flash})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 35 + Math.sin(Date.now() / 100) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 血条
    if (this.hp < this.maxHP) {
      const barWidth = 50;
      const barHeight = 4;
      const barX = screen.x - barWidth / 2;
      const barY = screen.y - this.bounds.height / 2 - 8;
      ctx.fillStyle = '#333';
      ctx.fillRect(barX, barY, barWidth, barHeight);

      // 阶段颜色
      const hpRatio = this.hp / this.maxHP;
      const barColor = hpRatio > 0.5 ? '#cc2222' : hpRatio > 0.25 ? '#cc6600' : '#cc0000';
      ctx.fillStyle = barColor;
      ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
    }

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // ── 阶段检测 ──

  private checkPhaseTransition(): void {
    const hpRatio = this.hp / this.maxHP;
    let newPhase: BossPhase = 1;

    if (hpRatio <= this.phaseThresholds[2]) newPhase = 3;
    else if (hpRatio <= this.phaseThresholds[1]) newPhase = 2;

    if (newPhase > this.currentPhase && !this.isTransitioning) {
      this.startPhaseTransition(newPhase);
    }
  }

  private startPhaseTransition(newPhase: BossPhase): void {
    this.isTransitioning = true;
    this.transitionTimer = this.transitionDuration;
    this.isInvincible = true;
    this.currentPhase = newPhase;

    // 切换技能组
    switch (newPhase) {
      case 2:
        this.abilities = this.getPhase2Abilities();
        this.phaseDamageMultiplier = 1.5;
        this.phaseSpeedMultiplier = 1.2;
        break;
      case 3:
        this.abilities = this.getPhase3Abilities();
        this.phaseDamageMultiplier = 2.0;
        this.phaseSpeedMultiplier = 1.4;
        break;
    }

    this.moveSpeed = this.enemyData.speed * this.phaseSpeedMultiplier;
  }

  private updateTransition(deltaTime: number): void {
    this.transitionTimer -= deltaTime;
    this.updateAuraParticles(deltaTime);

    // 转换期间产生大量粒子
    if (Math.random() > 0.5) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 20;
      this.auraParticles.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: -Math.cos(angle) * 30,
        vy: -Math.sin(angle) * 30,
        life: 500,
        maxLife: 500,
        size: 2 + Math.random() * 3,
        color: this.currentPhase === 2 ? '#ff8800' : '#ff2200',
      });
    }

    if (this.transitionTimer <= 0) {
      this.isTransitioning = false;
      this.isInvincible = false;
    }
  }

  // ── Boss战斗AI ──

  private doBossCombat(deltaTime: number): void {
    const player = this.engine?.getPlayer();
    if (!player || player.isDead()) return;

    this.target = player;
    const dist = this.distanceTo(player);

    // 追击
    if (dist > this.attackRange) {
      const dir = this.directionTo(player);
      this.move(dir, this.moveSpeed, deltaTime);
      this.updateFacingFromVector(dir);
      this.state = 'walking';
    } else {
      this.state = 'idle';
      this.updateFacingFromVector(this.directionTo(player));

      // 尝试使用技能
      if (!this.isAttacking && this.attackCooldownTimer <= 0) {
        this.tryUseAbility(player);
      }
    }

    // 攻击冷却
    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer -= deltaTime;
    }
  }

  private tryUseAbility(target: IEntity): void {
    // 按优先级尝试技能
    for (const ability of this.abilities) {
      const cd = this.abilityCooldowns.get(ability.name) ?? 0;
      if (cd > 0) continue;

      const dist = this.distanceTo(target as any);
      if (dist <= ability.range * 1.2) {
        ability.execute(this, target);
        this.abilityCooldowns.set(ability.name, ability.cooldown);
        this.attackCooldownTimer = this.attackCooldown;
        return;
      }
    }

    // 没有可用技能，普通攻击
    this.performAttack();
  }

  // ── 阶段1技能 ──

  private getPhase1Abilities(): BossAbility[] {
    return [
      {
        name: '横扫斩击',
        cooldown: 2000,
        damage: 50,
        range: 50,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          setTimeout(() => {
            if (boss.distanceTo(target as any) <= 50) {
              target.takeDamage(Math.floor(50 * boss.phaseDamageMultiplier), boss);
            }
            boss.isAttacking = false;
            boss.state = 'idle';
          }, 400);
        },
      },
      {
        name: '盾牌冲锋',
        cooldown: 3500,
        damage: 40,
        range: 120,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          const dir = boss.directionTo(target as any);
          // 冲刺
          const dashDist = 100;
          const dashDuration = 300;
          const startTime = Date.now();
          const dash = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < dashDuration) {
              boss.position.x += dir.x * (dashDist / dashDuration) * 16;
              boss.position.y += dir.y * (dashDist / dashDuration) * 16;
              requestAnimationFrame(dash);
            } else {
              if (boss.distanceTo(target as any) <= 45) {
                target.takeDamage(Math.floor(40 * boss.phaseDamageMultiplier), boss);
              }
              boss.isAttacking = false;
              boss.state = 'idle';
            }
          };
          requestAnimationFrame(dash);
        },
      },
    ];
  }

  // ── 阶段2技能 ──

  private getPhase2Abilities(): BossAbility[] {
    return [
      ...this.getPhase1Abilities(),
      {
        name: '火焰冲刺',
        cooldown: 4000,
        damage: 60,
        range: 150,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          const dir = boss.directionTo(target as any);
          const dashDist = 130;
          const dashDuration = 250;
          const startTime = Date.now();
          const trailParticles: Vector2[] = [];

          const dash = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < dashDuration) {
              boss.position.x += dir.x * (dashDist / dashDuration) * 16;
              boss.position.y += dir.y * (dashDist / dashDuration) * 16;
              trailParticles.push({ ...boss.position });
              requestAnimationFrame(dash);
            } else {
              if (boss.distanceTo(target as any) <= 50) {
                target.takeDamage(Math.floor(60 * boss.phaseDamageMultiplier), boss);
              }
              boss.isAttacking = false;
              boss.state = 'idle';
            }
          };
          requestAnimationFrame(dash);
        },
      },
    ];
  }

  // ── 阶段3技能 ──

  private getPhase3Abilities(): BossAbility[] {
    return [
      ...this.getPhase2Abilities(),
      {
        name: '混沌火焰AOE',
        cooldown: 6000,
        damage: 80,
        range: 100,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;

          setTimeout(() => {
            // 360° AOE
            const dist = boss.distanceTo(target as any);
            if (dist <= 100) {
              target.takeDamage(Math.floor(80 * boss.phaseDamageMultiplier), boss);
            }
            boss.isAttacking = false;
            boss.isInvincible = false;
            boss.state = 'idle';
          }, 800);
        },
      },
      {
        name: '狂暴连击',
        cooldown: 5000,
        damage: 35,
        range: 45,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';

          let hits = 0;
          const maxHits = 5;
          const hitInterval = setInterval(() => {
            if (hits >= maxHits || boss.isDead()) {
              clearInterval(hitInterval);
              boss.isAttacking = false;
              boss.state = 'idle';
              return;
            }
            if (boss.distanceTo(target as any) <= 50) {
              target.takeDamage(Math.floor(35 * boss.phaseDamageMultiplier), boss);
            }
            hits++;
          }, 250);
        },
      },
    ];
  }

  // ── 辅助 ──

  private getPhaseColor(): string {
    switch (this.currentPhase) {
      case 1: return '#884422';
      case 2: return '#aa4400';
      case 3: return '#cc2200';
      default: return '#884422';
    }
  }

  private updateAuraParticles(deltaTime: number): void {
    const dt = deltaTime / 1000;
    for (let i = this.auraParticles.length - 1; i >= 0; i--) {
      const p = this.auraParticles[i];
      p.life -= deltaTime;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.auraParticles.splice(i, 1);
    }

    // 持续产生光环
    if (this.currentPhase >= 2 && Math.random() > 0.7) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 15 + Math.random() * 15;
      this.auraParticles.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: (Math.random() - 0.5) * 10,
        vy: -20 - Math.random() * 20,
        life: 300 + Math.random() * 200,
        maxLife: 500,
        size: 1 + Math.random() * 2,
        color: this.currentPhase === 2 ? '#ff8800' : '#ff3300',
      });
    }
  }
}
