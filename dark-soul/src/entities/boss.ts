import { Enemy } from './enemy';
import type { EnemyData, BossPhase, Vector2 } from '../types';
import type { Entity as IEntity } from './entity';
import type { GameEngine } from '../core/engine';
import type { Camera } from '../core/camera';
import { vec2Normalize, vec2Sub, vec2FromAngle } from '../utils/math';
import { chance } from '../utils/random';
import { ArtGenerator } from '../effects/art-generator';
import enemiesData from '../data/enemies.json';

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
  private abilityState: 'none' | 'windup' | 'dash' | 'combo-hit' | 'aoe-cast' | 'summoning' = 'none';
  private abilityTimer: number = 0;
  private abilityTarget: IEntity | null = null;
  private abilityDamage: number = 0;
  private abilityRange: number = 0;
  private windupType: string = 'melee';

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

  // 召唤相关
  private summonCount: number = 0;
  private summonMax: number = 0;
  private summonTimer: number = 0;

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
        // 瞬移：dashSpeed=0 时直接传送到目标身后
        if (this.dashSpeed === 0 && this.abilityTimer <= 0) {
          if (this.abilityTarget && !this.abilityTarget.isDead()) {
            const targetPos = (this.abilityTarget as any).position;
            const behind = vec2Normalize(vec2Sub(this.position, targetPos));
            this.position = {
              x: targetPos.x + behind.x * 30,
              y: targetPos.y + behind.y * 30,
            };
            this.abilityTarget.takeDamage(Math.floor(this.dashDamage * this.phaseDamageMultiplier), this);
          }
          this.endAbility();
          break;
        }

        // 普通冲刺移动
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
              // 石化凝视：减速debuff
              if (this.windupType === 'petrify' && 'petrifyTimer' in this.abilityTarget) {
                (this.abilityTarget as any).petrifyTimer = 3000;
              }
            }
          }
          this.isInvincible = false;
          this.endAbility();
        }
        break;

      case 'summoning':
        this.summonTimer -= deltaTime;
        if (this.summonTimer <= 0 && this.summonCount < this.summonMax) {
          this.spawnSummonedEnemy();
          this.summonCount++;
          this.summonTimer = 800;
        }
        if (this.summonCount >= this.summonMax) {
          this.endAbility();
        }
        break;
    }
  }

  private executeWindupAttack(): void {
    if (this.abilityTarget && !this.abilityTarget.isDead()) {
      const dist = this.distanceTo(this.abilityTarget as any);

      switch (this.windupType) {
        case 'magic-bolt':
          // 魔法弹幕：远程攻击，无视距离
          this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
          break;

        case 'bone-spear':
          // 骨矛：远程攻击
          if (dist <= this.abilityRange) {
            this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
          }
          break;

        case 'petrify':
          // 石化凝视：AOE施法
          if (dist <= this.abilityRange) {
            this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
            if ('petrifyTimer' in this.abilityTarget) {
              (this.abilityTarget as any).petrifyTimer = 3000;
            }
          }
          break;

        default:
          // 普通近战横扫
          if (dist <= this.abilityRange) {
            this.abilityTarget.takeDamage(Math.floor(this.abilityDamage * this.phaseDamageMultiplier), this);
          }
          break;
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

  private spawnSummonedEnemy(): void {
    const skeletonData = (enemiesData as EnemyData[]).find((e: EnemyData) => e.id === 'skeleton');
    if (!skeletonData || !this.engine) return;

    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 30;
    const pos: Vector2 = {
      x: this.position.x + Math.cos(angle) * dist,
      y: this.position.y + Math.sin(angle) * dist,
    };

    // 召唤骷髅：半血、半伤、无掉落、不奖励灵魂
    const summonData: EnemyData = {
      ...skeletonData,
      baseHP: Math.floor(skeletonData.baseHP * 0.5),
      damage: Math.floor(skeletonData.damage * 0.5),
      soulsReward: 0,
      drops: [],
    };

    const enemy = new Enemy(pos, summonData, [pos]);
    this.engine.addEntity(enemy);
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

  // ── 阶段技能（按 bossId 差异化）──

  private getPhase1Abilities(): BossAbility[] {
    switch (this.bossId) {
      case 'crystal-sage':    return this.crystalSageP1();
      case 'cathedral-guardian': return this.cathedralGuardianP1();
      case 'skeleton-lord':   return this.skeletonLordP1();
      case 'twin-princes':    return this.twinPrincesP1();
      default:                return this.ashJudgeP1();
    }
  }

  private getPhase2Abilities(): BossAbility[] {
    switch (this.bossId) {
      case 'crystal-sage':    return [...this.crystalSageP1(), ...this.crystalSageP2()];
      case 'cathedral-guardian': return [...this.cathedralGuardianP1(), ...this.cathedralGuardianP2()];
      case 'skeleton-lord':   return [...this.skeletonLordP1(), ...this.skeletonLordP2()];
      case 'twin-princes':    return [...this.twinPrincesP1(), ...this.twinPrincesP2()];
      default:                return [...this.ashJudgeP1(), ...this.ashJudgeP2()];
    }
  }

  private getPhase3Abilities(): BossAbility[] {
    switch (this.bossId) {
      case 'crystal-sage':    return [...this.crystalSageP1(), ...this.crystalSageP2(), ...this.crystalSageP3()];
      case 'cathedral-guardian': return [...this.cathedralGuardianP1(), ...this.cathedralGuardianP2(), ...this.cathedralGuardianP3()];
      case 'skeleton-lord':   return [...this.skeletonLordP1(), ...this.skeletonLordP2(), ...this.skeletonLordP3()];
      case 'twin-princes':    return [...this.twinPrincesP1(), ...this.twinPrincesP2(), ...this.twinPrincesP3()];
      default:                return [...this.ashJudgeP1(), ...this.ashJudgeP2(), ...this.ashJudgeP3()];
    }
  }

  // ── Ash Judge (灰烬审判者) ── 原有技能组

  private ashJudgeP1(): BossAbility[] {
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
          boss.windupType = 'melee';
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

  private ashJudgeP2(): BossAbility[] {
    return [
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

  private ashJudgeP3(): BossAbility[] {
    return [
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
          boss.windupType = 'melee';
          boss.abilityTimer = 800;
          boss.abilityTarget = target;
          boss.abilityDamage = 80;
          boss.abilityRange = 100;
        },
      },
      {
        name: '狂暴连击',
        cooldown: 5000,
        damage: 25,
        range: 45,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 5;
          boss.comboInterval = 250;
          boss.comboTimer = 0;
          boss.comboDamage = 25;
        },
      },
    ];
  }

  // ── Crystal Sage (结晶老者) ── 魔法远程 + 瞬移

  private crystalSageP1(): BossAbility[] {
    return [
      {
        name: '魔法弹幕',
        cooldown: 2500,
        damage: 55,
        range: 200,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'magic-bolt';
          boss.abilityTimer = 600;
          boss.abilityTarget = target;
          boss.abilityDamage = 55;
          boss.abilityRange = 200;
        },
      },
      {
        name: '瞬移',
        cooldown: 5000,
        damage: 0,
        range: 300,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'dash';
          boss.abilityTimer = 200;
          boss.abilityTarget = target;
          boss.dashDirection = { x: 0, y: 0 };
          boss.dashSpeed = 0;
          boss.dashDuration = 0;
          boss.dashDamage = 0;
          boss.dashRange = 30;
          boss.dashTrailActive = false;
        },
      },
    ];
  }

  private crystalSageP2(): BossAbility[] {
    return [
      {
        name: '分身术',
        cooldown: 20000,
        damage: 0,
        range: 400,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'melee';
          boss.abilityTimer = 1000;
          boss.abilityTarget = target;
          boss.abilityDamage = 0;
          boss.abilityRange = 400;
        },
      },
    ];
  }

  private crystalSageP3(): BossAbility[] {
    return [
      {
        name: '三重魔法弹幕',
        cooldown: 3000,
        damage: 45,
        range: 250,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 3;
          boss.comboInterval = 400;
          boss.comboTimer = 0;
          boss.comboDamage = 45;
        },
      },
      {
        name: '魔法爆破',
        cooldown: 8000,
        damage: 90,
        range: 120,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'melee';
          boss.abilityTimer = 1000;
          boss.abilityTarget = target;
          boss.abilityDamage = 90;
          boss.abilityRange = 120;
        },
      },
    ];
  }

  // ── Cathedral Guardian (教堂守卫) ── 重型坦克 + 神圣系

  private cathedralGuardianP1(): BossAbility[] {
    return [
      {
        name: '重击',
        cooldown: 2500,
        damage: 70,
        range: 55,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'melee';
          boss.abilityTimer = 600;
          boss.abilityTarget = target;
          boss.abilityDamage = 70;
          boss.abilityRange = 55;
        },
      },
      {
        name: '盾牌冲锋',
        cooldown: 4000,
        damage: 50,
        range: 130,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'dash';
          boss.abilityTimer = 350;
          boss.abilityTarget = target;
          boss.dashDirection = boss.directionTo(target as any);
          boss.dashSpeed = 380;
          boss.dashDuration = 350;
          boss.dashDamage = 50;
          boss.dashRange = 50;
          boss.dashTrailActive = false;
        },
      },
    ];
  }

  private cathedralGuardianP2(): BossAbility[] {
    return [
      {
        name: '神圣光柱',
        cooldown: 5000,
        damage: 65,
        range: 110,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'melee';
          boss.abilityTimer = 700;
          boss.abilityTarget = target;
          boss.abilityDamage = 65;
          boss.abilityRange = 110;
        },
      },
    ];
  }

  private cathedralGuardianP3(): BossAbility[] {
    return [
      {
        name: '石化凝视',
        cooldown: 8000,
        damage: 40,
        range: 100,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'petrify';
          boss.abilityTimer = 500;
          boss.abilityTarget = target;
          boss.abilityDamage = 40;
          boss.abilityRange = 100;
        },
      },
      {
        name: '狂暴连击',
        cooldown: 6000,
        damage: 30,
        range: 50,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 4;
          boss.comboInterval = 300;
          boss.comboTimer = 0;
          boss.comboDamage = 30;
        },
      },
    ];
  }

  // ── Skeleton Lord (骷髅王) ── 召唤系 + 毒

  private skeletonLordP1(): BossAbility[] {
    return [
      {
        name: '横扫斩击',
        cooldown: 2000,
        damage: 45,
        range: 50,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'melee';
          boss.abilityTimer = 400;
          boss.abilityTarget = target;
          boss.abilityDamage = 45;
          boss.abilityRange = 50;
        },
      },
      {
        name: '骨矛',
        cooldown: 3000,
        damage: 55,
        range: 180,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'bone-spear';
          boss.abilityTimer = 500;
          boss.abilityTarget = target;
          boss.abilityDamage = 55;
          boss.abilityRange = 180;
        },
      },
    ];
  }

  private skeletonLordP2(): BossAbility[] {
    return [
      {
        name: '召唤骷髅',
        cooldown: 15000,
        damage: 0,
        range: 400,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'summoning';
          boss.abilityTarget = target;
          boss.summonCount = 0;
          boss.summonMax = 2;
          boss.summonTimer = 0;
        },
      },
    ];
  }

  private skeletonLordP3(): BossAbility[] {
    return [
      {
        name: '死亡领域',
        cooldown: 8000,
        damage: 60,
        range: 120,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'melee';
          boss.abilityTimer = 800;
          boss.abilityTarget = target;
          boss.abilityDamage = 60;
          boss.abilityRange = 120;
        },
      },
      {
        name: '骨矛连发',
        cooldown: 4000,
        damage: 40,
        range: 200,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 3;
          boss.comboInterval = 350;
          boss.comboTimer = 0;
          boss.comboDamage = 40;
        },
      },
    ];
  }

  // ── Twin Princes (双王子) ── 瞬移斩击 + 协同

  private twinPrincesP1(): BossAbility[] {
    return [
      {
        name: '协同斩击',
        cooldown: 2000,
        damage: 60,
        range: 50,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'melee';
          boss.abilityTimer = 350;
          boss.abilityTarget = target;
          boss.abilityDamage = 60;
          boss.abilityRange = 50;
        },
      },
      {
        name: '瞬移斩',
        cooldown: 4000,
        damage: 50,
        range: 200,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'dash';
          boss.abilityTimer = 200;
          boss.abilityTarget = target;
          boss.dashDirection = { x: 0, y: 0 };
          boss.dashSpeed = 0;
          boss.dashDuration = 0;
          boss.dashDamage = 50;
          boss.dashRange = 30;
          boss.dashTrailActive = false;
        },
      },
    ];
  }

  private twinPrincesP2(): BossAbility[] {
    return [
      {
        name: '洛里斯火球',
        cooldown: 3500,
        damage: 70,
        range: 200,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'windup';
          boss.windupType = 'magic-bolt';
          boss.abilityTimer = 500;
          boss.abilityTarget = target;
          boss.abilityDamage = 70;
          boss.abilityRange = 200;
        },
      },
      {
        name: '瞬移连击',
        cooldown: 6000,
        damage: 40,
        range: 200,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 3;
          boss.comboInterval = 300;
          boss.comboTimer = 0;
          boss.comboDamage = 40;
        },
      },
    ];
  }

  private twinPrincesP3(): BossAbility[] {
    return [
      {
        name: '合体重击',
        cooldown: 7000,
        damage: 100,
        range: 110,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.isInvincible = true;
          boss.abilityState = 'aoe-cast';
          boss.windupType = 'melee';
          boss.abilityTimer = 900;
          boss.abilityTarget = target;
          boss.abilityDamage = 100;
          boss.abilityRange = 110;
        },
      },
      {
        name: '连续瞬移斩',
        cooldown: 5000,
        damage: 35,
        range: 250,
        execute: (boss, target) => {
          boss.isAttacking = true;
          boss.state = 'attacking';
          boss.abilityState = 'combo-hit';
          boss.abilityTarget = target;
          boss.comboHits = 0;
          boss.comboMaxHits = 4;
          boss.comboInterval = 350;
          boss.comboTimer = 0;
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
