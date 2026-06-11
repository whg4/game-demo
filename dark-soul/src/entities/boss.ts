import { Enemy } from './enemy';
import type { EnemyData, BossPhase, Vector2 } from '../types';
import type { Entity as IEntity } from './entity';
import type { GameEngine } from '../core/engine';
import type { Camera } from '../core/camera';
import { vec2Normalize, vec2Sub, vec2FromAngle } from '../utils/math';
import { chance } from '../utils/random';
import { ArtGenerator } from '../effects/art-generator';

interface BossAbility {
  name: string;
  cooldown: number;
  damage: number;
  range: number;
  execute: (boss: Boss, target: IEntity) => void;
}

/**
 * Boss实体 - 3阶段战斗系统。
 * 所有能力动画通过 deltaTime 驱动，不使用外部计时器。
 */
export class Boss extends Enemy {
  /** Boss 唯一标识（如 'iudex-gundyr'） */
  bossId: string;
  /** 当前战斗阶段（1/2/3） */
  currentPhase: BossPhase = 1;
  private phaseThresholds: number[] = [1.0, 0.5, 0.25];
  /** 是否正在阶段转换动画中（期间无敌） */
  isTransitioning: boolean = false;
  private transitionTimer: number = 0;
  private transitionDuration: number = 1500;

  // 阶段技能
  private abilities: BossAbility[] = [];
  private abilityCooldowns: Map<string, number> = new Map();

  // 阶段加成
  private phaseDamageMultiplier: number = 1;
  private phaseSpeedMultiplier: number = 1;

  // ── 技能动画状态（替代 setTimeout / rAF / setInterval）──
  private abilityState: 'none' | 'windup' | 'dash' | 'combo-hit' | 'aoe-cast' = 'none';
  private abilityTimer: number = 0;
  private abilityTarget: IEntity | null = null;
  private abilityDamage: number = 0;
  private abilityRange: number = 0;

  // 冲刺相关
  private dashDirection: Vector2 = { x: 0, y: 0 };
  private dashSpeed: number = 0;
  private dashDuration: number = 0;
  private dashDamage: number = 0;
  private dashRange: number = 0;
  private dashTrailActive: boolean = false;

  // 狂暴连击相关
  private comboHits: number = 0;
  private comboMaxHits: number = 0;
  private comboInterval: number = 250;
  private comboTimer: number = 0;
  private comboDamage: number = 0;

  // Boss特效
  private auraParticles: Array<{
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; size: number; color: string;
  }> = [];

  // 火焰冲刺轨迹
  private trailParticles: Array<{
    x: number; y: number; life: number;
  }> = [];

  /**
   * @param position 初始位置
   * @param data 敌人数据
   * @param bossId Boss 唯一标识
   * @param patrolPoints 巡逻路径
   */
  constructor(position: Vector2, data: EnemyData, bossId: string, patrolPoints?: Vector2[]) {
    super(position, data, patrolPoints);
    this.bossId = bossId;
    this.bounds = { x: 0, y: 0, width: 40, height: 40 };
    this.canBlock = true;
    this.abilities = this.getPhase1Abilities();
  }

  /** 每帧更新：阶段检测 + 技能动画 + 粒子效果 */
  update(deltaTime: number): void {
    if (this.isDead()) return;

    // 必须调用父类 update 以递减无敌计时器
    super.update(deltaTime);

    if (this.isTransitioning) {
      this.updateTransition(deltaTime);
      return;
    }

    // 更新技能动画状态
    if (this.abilityState !== 'none') {
      this.updateAbilityState(deltaTime);
      this.updateAuraParticles(deltaTime);
      this.updateTrailParticles(deltaTime);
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
    this.updateTrailParticles(deltaTime);

    // 使用Boss特定战斗逻辑
    this.doBossCombat(deltaTime);
  }

  // ── 技能动画状态机 ──

  private updateAbilityState(deltaTime: number): void {
    this.abilityTimer -= deltaTime;

    switch (this.abilityState) {
      case 'windup':
        // 蓄力阶段，等待 timer 到 0 后执行攻击
        if (this.abilityTimer <= 0) {
          this.executeWindupAttack();
        }
        break;

      case 'dash':
        // 冲刺移动
        this.position.x += this.dashDirection.x * this.dashSpeed * (deltaTime / 1000);
        this.position.y += this.dashDirection.y * this.dashSpeed * (deltaTime / 1000);

        // 火焰冲刺产生轨迹
        if (this.dashTrailActive) {
          this.trailParticles.push({
            x: this.position.x,
            y: this.position.y,
            life: 300,
          });
        }

        if (this.abilityTimer <= 0) {
          // 冲刺结束，检测命中
          if (this.abilityTarget && !this.abilityTarget.isDead()) {
            if (this.distanceTo(this.abilityTarget as any) <= this.dashRange) {
              this.abilityTarget.takeDamage(Math.floor(this.dashDamage * this.phaseDamageMultiplier), this);
            }
          }
          this.endAbility();
        }
        break;

      case 'combo-hit':
        this.comboTimer -= deltaTime;
        if (this.comboTimer <= 0) {
          this.comboTimer = this.comboInterval;
          if (this.comboHits < this.comboMaxHits && this.abilityTarget && !this.abilityTarget.isDead()) {
            if (this.distanceTo(this.abilityTarget as any) <= 50) {
              this.abilityTarget.takeDamage(Math.floor(this.comboDamage * this.phaseDamageMultiplier), this);
            }
            this.comboHits++;
          }
          if (this.comboHits >= this.comboMaxHits || !this.abilityTarget || this.abilityTarget.isDead() || this.isDead()) {
            this.endAbility();
          }
        }
        break;

      case 'aoe-cast':
        // 施法中，等待 timer 到 0 后执行AOE
        if (this.abilityTimer <= 0) {
          if (this.abilityTarget && !this.abilityTarget.isDead()) {
            const dist = this.distanceTo(this.abilityTarget as any);
            if (dist <= this.abilityRange) {
              this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
            }
          }
          this.isInvincible = false;
          this.endAbility();
        }
        break;
    }
  }

  private executeWindupAttack(): void {
    // 横扫斩击命中检测
    if (this.abilityTarget && !this.abilityTarget.isDead()) {
      if (this.distanceTo(this.abilityTarget as any) <= this.abilityRange) {
        this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
      }
    }
    this.endAbility();
  }

  private endAbility(): void {
    this.abilityState = 'none';
    this.isAttacking = false;
    this.state = 'idle';
    this.abilityTarget = null;
    this.dashTrailActive = false;
  }

  /** 渲染 Boss 精灵、光环粒子和飞行轨迹粒子 */
  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);

    // 火焰冲刺轨迹
    for (const p of this.trailParticles) {
      const ps = camera.worldToScreen({ x: p.x, y: p.y });
      const alpha = p.life / 300;
      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = '#ff4400';
      ctx.beginPath();
      ctx.arc(ps.x, ps.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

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

    // Boss身体（程序化像素精灵）
    ArtGenerator.drawBoss(ctx, screen.x, screen.y, this.bossId, this.currentPhase);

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

  /** 开始阶段转换：屏幕闪光 + 相机震动 + 无敌 + 速度/伤害提升 */
  startPhaseTransition(newPhase: BossPhase): void {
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
          boss.abilityState = 'windup';
          boss.abilityTimer = 400;
          boss.abilityTarget = target;
          boss.abilityDamage = 50;
          boss.abilityRange = 50;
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
          boss.abilityState = 'dash';
          boss.abilityTimer = 300;
          boss.abilityTarget = target;
          boss.dashDirection = boss.directionTo(target as any);
          boss.dashSpeed = 400;
          boss.dashDuration = 300;
          boss.dashDamage = 40;
          boss.dashRange = 45;
          boss.dashTrailActive = false;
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
          boss.abilityState = 'dash';
          boss.abilityTimer = 250;
          boss.abilityTarget = target;
          boss.dashDirection = boss.directionTo(target as any);
          boss.dashSpeed = 520;
          boss.dashDuration = 250;
          boss.dashDamage = 60;
          boss.dashRange = 50;
          boss.dashTrailActive = true;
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
          boss.abilityState = 'aoe-cast';
          boss.abilityTimer = 800;
          boss.abilityTarget = target;
          boss.abilityDamage = 80;
          boss.abilityRange = 100;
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
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 5;
          boss.comboInterval = 250;
          boss.comboTimer = 0; // 立即开始第一次打击
          boss.comboDamage = 35;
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

  private updateTrailParticles(deltaTime: number): void {
    for (let i = this.trailParticles.length - 1; i >= 0; i--) {
      this.trailParticles[i].life -= deltaTime;
      if (this.trailParticles[i].life <= 0) {
        this.trailParticles.splice(i, 1);
      }
    }
  }
}
