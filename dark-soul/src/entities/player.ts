import { Entity } from './entity';
import { Enemy } from './enemy';
import { HiddenWall } from './hidden-wall';
import { getWeaponData } from '../systems/equipment';
import { EquipmentSystem } from '../systems/equipment';
import { ArtGenerator } from '../effects/art-generator';
import type { Vector2, Direction, PlayerStats, EquipmentSlots, InventoryItem } from '../types';
import type { GameEngine } from '../core/engine';
import { vec2Normalize, directionToVector, vec2Add } from '../utils/math';
import { clamp } from '../utils/math';

/**
 * 玩家实体 - 包含完整的战斗系统、体力系统、装备系统。
 * 支持轻攻击连击、重攻击、闪避（i帧）、格挡（弹反窗口）。
 */
export class Player extends Entity {
  /** 玩家RPG属性 */
  stats: PlayerStats;
  /** 装备槽位 */
  equipment: EquipmentSlots;
  /** 背包物品列表 */
  inventory: InventoryItem[] = [];

  // 体力
  stamina: number = 100;
  staminaRecoveryRate: number = 15;
  staminaRecoveryDelay: number = 0;
  private staminaRecoveryDelayMax: number = 500;

  // 战斗状态
  isAttacking: boolean = false;
  isDodging: boolean = false;
  isBlocking: boolean = false;
  isExhausted: boolean = false;

  // 连击
  attackCombo: number = 0;
  lastAttackTime: number = 0;
  private comboWindow: number = 500;
  attackHitboxActive: boolean = false;
  private attackTimer: number = 0;
  private attackDuration: number = 200;

  // 闪避
  dodgeTimer: number = 0;
  dodgeDuration: number = 300;
  dodgeSpeed: number = 400;
  dodgeDirection: Vector2 = { x: 0, y: 1 };

  // 无敌
  iFrameDuration: number = 220;

  // 攻击命中标记（每段攻击每个敌人只命中一次）
  private attackHitEntities: Set<string> = new Set();

  // 移动速度
  moveSpeed: number = 150;

  // 血迹
  bloodstain: { position: Vector2; souls: number } | null = null;

  // 人性系统
  humanity: number = 0;
  isHuman: boolean = false; // 人形态

  // 中毒系统
  isPoisoned: boolean = false;
  poisonTimer: number = 0;
  private poisonDamageRate: number = 5; // 每秒掉血
  private poisonTickTimer: number = 0;

  // 石化凝视debuff（减速）
  petrifyTimer: number = 0;

  // 武器强化等级 (weaponId → level, 0~10)
  weaponReinforceLevels: Map<string, number> = new Map();

  // 基础属性（不含戒指加成，用于戒指重新计算）
  _baseStats: PlayerStats | null = null;

  // 戒指扩展加成
  _ringStaminaRecovery: number = 0;
  _ringDefense: number = 0;
  _ringSoulBonus: number = 0;

  // 重生点
  respawnPoint: Vector2 = { x: 0, y: 0 };

  constructor(position: Vector2) {
    super(position);
    this.collisionLayer = 'player';
    this.bounds = { x: 0, y: 0, width: 24, height: 24 };
    this.frameWidth = 32;
    this.frameHeight = 32;
    this.animationSpeed = 120;

    this.stats = {
      level: 1,
      souls: 0,
      heldSouls: 0,
      vitality: 12,
      endurance: 12,
      strength: 12,
      dexterity: 12,
      intelligence: 10,
      faith: 10,
      maxHP: 760,
      maxStamina: 140,
      maxEquipLoad: 64,
    };

    this.equipment = {
      weapon1: 'rusted-sword',
      weapon2: null,
      helmet: null,
      chest: null,
      gloves: null,
      boots: null,
      ring1: null,
      ring2: null,
    };

    this.maxHP = this.stats.maxHP;
    this.hp = this.maxHP;
    this.stamina = this.stats.maxStamina;
    this.respawnPoint = { ...position };
  }

  update(deltaTime: number): void {
    super.update(deltaTime);

    if (this.isDead()) return;

    this.updateStamina(deltaTime);
    this.updatePoison(deltaTime);
    this.updatePetrify(deltaTime);
    this.updateDodge(deltaTime);
    this.updateAttack(deltaTime);
    this.checkAttackHit();
    this.handleMovement(deltaTime);
    this.handleCombat();
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    const screen = camera.worldToScreen(this.position);

    // 受击闪烁
    if (this.isInvincible && Math.floor(Date.now() / 80) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    if (this.spriteSheet) {
      const row = this.getDirectionRow();
      const flipX = this.facing === 'left' || this.facing === 'up-left' || this.facing === 'down-left';
      ctx.save();
      const cx = screen.x;
      const cy = screen.y;
      ctx.translate(cx, cy);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(
        this.spriteSheet,
        this.currentFrame * this.frameWidth, row * this.frameHeight,
        this.frameWidth, this.frameHeight,
        -this.frameWidth / 2, -this.frameHeight / 2,
        this.frameWidth, this.frameHeight
      );
      ctx.restore();
    } else {
      // 程序化像素精灵
      ArtGenerator.drawPlayer(ctx, screen.x, screen.y, this.facing, this.isHuman);

      // 方向指示（小三角）
      const dir = directionToVector(this.facing);
      ctx.fillStyle = 'rgba(136, 187, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(screen.x + dir.x * 14, screen.y + dir.y * 14, 3, 0, Math.PI * 2);
      ctx.fill();

      // 攻击范围指示
      if (this.isAttacking) {
        ctx.strokeStyle = 'rgba(255,255,100,0.6)';
        ctx.lineWidth = 2;
        const attackRange = 30;
        ctx.beginPath();
        ctx.arc(
          screen.x + dir.x * attackRange,
          screen.y + dir.y * attackRange,
          12, 0, Math.PI * 2
        );
        ctx.stroke();
      }
    }

    // 人形态光环
    if (this.isHuman) {
      const glowRadius = 20 + Math.sin(Date.now() / 300) * 3;
      const glow = ctx.createRadialGradient(screen.x, screen.y, 0, screen.x, screen.y, glowRadius);
      glow.addColorStop(0, 'rgba(255,220,100,0.25)');
      glow.addColorStop(0.7, 'rgba(255,180,50,0.1)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 中毒视觉效果
    if (this.isPoisoned && Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = 'rgba(0,180,0,0.15)';
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  protected getPlaceholderColor(): string {
    return '#4488ff';
  }

  // ── 移动 ──

  private handleMovement(deltaTime: number): void {
    if (this.isAttacking || this.isDodging || this.isExhausted) return;

    const input = this.engine.input;
    let dx = 0;
    let dy = 0;

    if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) dy = -1;
    if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) dy = 1;
    if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) dx = -1;
    if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) dx = 1;

    // 触屏摇杆输入
    const touch = this.engine.touchControls;
    if (touch.isActive && (Math.abs(touch.moveX) > 0.2 || Math.abs(touch.moveY) > 0.2)) {
      dx = touch.moveX;
      dy = touch.moveY;
    }

    if (dx === 0 && dy === 0) {
      this.state = 'idle';
      return;
    }

    // 更新朝向
    this.updateFacing(dx, dy);

    // 标准化对角线移动
    const dir = vec2Normalize({ x: dx, y: dy });
    const speed = this.petrifyTimer > 0 ? this.moveSpeed * 0.5 : this.moveSpeed;
    this.move(dir, speed, deltaTime);
    this.state = 'walking';
  }

  private updateFacing(dx: number, dy: number): void {
    if (dx === 0 && dy === -1) this.facing = 'up';
    else if (dx === 0 && dy === 1) this.facing = 'down';
    else if (dx === -1 && dy === 0) this.facing = 'left';
    else if (dx === 1 && dy === 0) this.facing = 'right';
    else if (dx === -1 && dy === -1) this.facing = 'up-left';
    else if (dx === 1 && dy === -1) this.facing = 'up-right';
    else if (dx === -1 && dy === 1) this.facing = 'down-left';
    else if (dx === 1 && dy === 1) this.facing = 'down-right';
  }

  // ── 战斗输入 ──

  private handleCombat(): void {
    const input = this.engine.input;

    if (this.isExhausted) return;

    const touch = this.engine.touchControls;

    // 轻攻击
    if (input.isKeyPressed('KeyJ') || input.isMousePressed(0) || touch.attackPressed) {
      this.lightAttack();
      if (touch.attackPressed) touch.attackPressed = false; // 消费触屏输入
    }

    // 重攻击（触屏暂不支持重攻击，使用攻击代替）
    if (input.isKeyPressed('KeyK') || input.isMousePressed(2)) {
      this.heavyAttack();
    }

    // 闪避
    if (input.isKeyPressed('Space') || touch.dodgePressed) {
      this.dodge();
      if (touch.dodgePressed) touch.dodgePressed = false;
    }

    // 格挡
    if (input.isKeyDown('KeyL') || input.isKeyDown('ShiftLeft') || touch.blockPressed) {
      this.startBlock();
    } else {
      this.stopBlock();
    }
  }

  // ── 轻攻击 ──

  /**
   * 轻攻击 - 3段连击，每段消耗10体力
   * 连击窗口500ms内再次攻击进入下一段
   */
  lightAttack(): void {
    if (this.stamina < 10 || this.isAttacking || this.isDodging) return;

    this.stamina -= 10;
    this.staminaRecoveryDelay = this.staminaRecoveryDelayMax;

    const now = Date.now();
    if (now - this.lastAttackTime < this.comboWindow) {
      this.attackCombo = (this.attackCombo + 1) % 3;
    } else {
      this.attackCombo = 0;
    }
    this.lastAttackTime = now;

    this.isAttacking = true;
    this.attackHitboxActive = true;
    this.attackHitEntities.clear();
    this.attackTimer = this.attackDuration;
    this.state = 'attacking';
  }

  // ── 重攻击 ──

  /**
   * 重攻击 - 单次高伤害，消耗25体力
   * 伤害倍率1.8x，持续时间1.5x
   */
  heavyAttack(): void {
    if (this.stamina < 25 || this.isAttacking || this.isDodging) return;

    this.stamina -= 25;
    this.staminaRecoveryDelay = this.staminaRecoveryDelayMax;

    this.isAttacking = true;
    this.attackHitboxActive = true;
    this.attackHitEntities.clear();
    this.attackTimer = this.attackDuration * 1.5;
    this.attackCombo = -1; // 标记为重攻击
    this.state = 'attacking';
  }

  // ── 闪避 ──

  /**
   * 闪避 - 消耗20体力，获得300ms无敌帧
   * 装备重量影响闪避类型：轻/中/慢/无法闪避
   */
  dodge(): void {
    if (this.stamina < 20 || this.isDodging) return;

    this.stamina -= 20;
    this.staminaRecoveryDelay = this.staminaRecoveryDelayMax;

    this.isDodging = true;
    this.isInvincible = true;
    this.invincibleTimer = this.iFrameDuration;
    this.dodgeTimer = this.dodgeDuration;
    this.dodgeDirection = directionToVector(this.facing);
    this.state = 'dodging';
  }

  // ── 格挡 ──

  private blockStartTime: number = 0;
  private parryWindow: number = 200; // 完美弹反窗口(ms)

  startBlock(): void {
    if (this.isAttacking || this.isDodging) return;
    if (!this.isBlocking) {
      this.blockStartTime = Date.now();
    }
    this.isBlocking = true;
    this.state = 'blocking';
  }

  stopBlock(): void {
    this.isBlocking = false;
    if (this.state === 'blocking') {
      this.state = 'idle';
    }
  }

  // 完美弹反判定
  isParryWindow(): boolean {
    if (!this.isBlocking) return false;
    return Date.now() - this.blockStartTime < this.parryWindow;
  }

  // ── 体力系统 ──

  private updateStamina(deltaTime: number): void {
    // 耗尽惩罚
    if (this.isExhausted) {
      this.staminaRecoveryDelay -= deltaTime;
      if (this.staminaRecoveryDelay <= 0) {
        this.isExhausted = false;
      }
      return;
    }

    // 格挡持续消耗
    if (this.isBlocking) {
      this.stamina -= 0.15 * (deltaTime / 16.67);
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.isExhausted = true;
        this.staminaRecoveryDelay = 1500;
        this.stopBlock();
      }
      return;
    }

    // 攻击/闪避后延迟恢复
    if (this.staminaRecoveryDelay > 0) {
      this.staminaRecoveryDelay -= deltaTime;
      return;
    }

    // 恢复体力（含戒指加成）
    const recoveryRate = this.staminaRecoveryRate + this._ringStaminaRecovery;
    this.stamina = Math.min(
      this.stats.maxStamina,
      this.stamina + (recoveryRate * deltaTime) / 1000
    );
  }

  // ── 中毒更新 ──

  private updatePoison(deltaTime: number): void {
    if (!this.isPoisoned) return;

    this.poisonTimer -= deltaTime;
    this.poisonTickTimer -= deltaTime;

    // 每0.5秒掉一次血
    if (this.poisonTickTimer <= 0) {
      this.poisonTickTimer = 500;
      this.hp = Math.max(1, this.hp - this.poisonDamageRate); // 中毒不会致死，最低保留1HP
    }

    // 中毒持续30秒
    if (this.poisonTimer <= 0) {
      this.isPoisoned = false;
      this.poisonTimer = 0;
    }
  }

  /** 使玩家中毒 */
  applyPoison(duration: number = 30000): void {
    this.isPoisoned = true;
    this.poisonTimer = duration;
    this.poisonTickTimer = 500;
  }

  private updatePetrify(deltaTime: number): void {
    if (this.petrifyTimer > 0) {
      this.petrifyTimer -= deltaTime;
      if (this.petrifyTimer <= 0) this.petrifyTimer = 0;
    }
  }

  // ── 闪避更新 ──

  private updateDodge(deltaTime: number): void {
    if (!this.isDodging) return;

    this.dodgeTimer -= deltaTime;
    const dt = deltaTime / 1000;
    this.position.x += this.dodgeDirection.x * this.dodgeSpeed * dt;
    this.position.y += this.dodgeDirection.y * this.dodgeSpeed * dt;

    if (this.dodgeTimer <= 0) {
      this.isDodging = false;
      if (this.state === 'dodging') this.state = 'idle';
    }
  }

  // ── 攻击更新 ──

  private updateAttack(deltaTime: number): void {
    if (!this.isAttacking) return;

    this.attackTimer -= deltaTime;
    if (this.attackTimer <= 0) {
      this.isAttacking = false;
      this.attackHitboxActive = false;
      this.attackHitEntities.clear();
      if (this.state === 'attacking') this.state = 'idle';
    }
  }

  // ── 攻击命中检测 ──

  private checkAttackHit(): void {
    if (!this.attackHitboxActive) return;
    if (!this.engine) return;

    const attackRange = 32;
    const dir = directionToVector(this.facing);
    const hitCenter = {
      x: this.position.x + dir.x * attackRange,
      y: this.position.y + dir.y * attackRange,
    };
    const hitRadius = 18;

    for (const entity of this.engine.entities) {
      if (!(entity instanceof Enemy)) continue;
      if (!entity.active || entity.isDead()) continue;
      if (this.attackHitEntities.has(entity.id)) continue;

      const dx = entity.position.x - hitCenter.x;
      const dy = entity.position.y - hitCenter.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < hitRadius + entity.bounds.width / 2) {
        // 计算伤害
        let damage = this.stats.strength * 3 + 20; // 基础伤害
        const weaponId = this.equipment.weapon1;
        const weapon = weaponId ? getWeaponData(weaponId) : null;
        if (weapon) {
          const reinforceLevel = this.weaponReinforceLevels.get(weaponId!) ?? 0;
          const reinforceMultiplier = 1 + reinforceLevel * 0.1; // 每级+10%
          damage = Math.floor((weapon.damage + this.stats.strength * weapon.scaling.str + this.stats.dexterity * weapon.scaling.dex) * reinforceMultiplier);
        }
        // 重攻击加成
        if (this.attackCombo === 0 && this.lastAttackTime === 0) {
          damage = Math.floor(damage * 1.8);
        }
        // 背后攻击加成
        if (this.isBackAttack(entity)) {
          damage = Math.floor(damage * 1.5);
        }

        entity.takeDamage(damage, this);
        this.attackHitEntities.add(entity.id);
      }
    }

    // 暗墙命中检测
    for (const entity of this.engine.entities) {
      if (!(entity instanceof HiddenWall)) continue;
      if (!entity.active || entity.isRevealed) continue;
      if (this.attackHitEntities.has(entity.id)) continue;

      const dx = entity.position.x - hitCenter.x;
      const dy = entity.position.y - hitCenter.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < hitRadius + 16) {
        entity.hit(this.engine);
        this.attackHitEntities.add(entity.id);
      }
    }
  }

  private isBackAttack(target: Entity): boolean {
    const dirToTarget = this.directionTo(target);
    const targetDir = directionToVector(target.facing);
    const dot = dirToTarget.x * targetDir.x + dirToTarget.y * targetDir.y;
    return dot > 0.5;
  }

  // ── 受伤 ──

  takeDamage(amount: number, source?: Entity): void {
    if (this.isInvincible || this.isDead()) return;

    let finalDamage = amount;

    // 防具减伤（含戒指加成）
    const totalDefense = EquipmentSystem.getTotalDefense(this) + this._ringDefense;
    finalDamage = Math.max(1, finalDamage - Math.floor(totalDefense * 0.3));

    // 格挡减伤
    if (this.isBlocking && source) {
      const blockAngle = Math.abs(this.angleTo(source));
      // 正面格挡减伤50%
      finalDamage = Math.floor(finalDamage * 0.5);
      this.stamina -= 15;
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.isExhausted = true;
        this.staminaRecoveryDelay = 1500;
        this.stopBlock();
      }
    }

    this.hp = Math.max(0, this.hp - finalDamage);

    // 受击后短暂无敌
    this.isInvincible = true;
    this.invincibleTimer = 300;

    // 受击硬直
    this.isAttacking = false;
    this.attackHitboxActive = false;
    this.state = 'hurt';

    if (this.hp <= 0) {
      this.die();
    }
  }

  // ── 死亡 ──

  /**
   * 玩家死亡 - 丢弃灵魂到血迹，恢复不死形态
   */
  die(): void {
    // 丢弃灵魂到血迹
    if (this.stats.heldSouls > 0) {
      this.bloodstain = {
        position: { ...this.position },
        souls: this.stats.heldSouls,
      };
      this.stats.heldSouls = 0;
    }

    // 死亡后恢复为不死形态
    this.isHuman = false;
    this.isPoisoned = false;
    this.poisonTimer = 0;

    this.state = 'dead';
    this.active = false;
    this.hp = 0;
  }

  // ── 重生 ──

  /**
   * 重生 - 恢复满HP/体力，传送到重生点，清除所有战斗状态
   */
  respawn(): void {
    this.hp = this.maxHP;
    this.stamina = this.stats.maxStamina;
    this.isExhausted = false;
    this.isAttacking = false;
    this.isDodging = false;
    this.isBlocking = false;
    this.isInvincible = false;
    this.invincibleTimer = 0;
    this.state = 'idle';
    this.active = true;
    this.position = { ...this.respawnPoint };
  }

  // ── 拾取血迹 ──

  collectBloodstain(): void {
    if (!this.bloodstain) return;
    this.stats.heldSouls += this.bloodstain.souls;
    this.bloodstain = null;
  }

  // ── 升级 ──

  getLevelUpCost(): number {
    return this.stats.level * 40 + 80;
  }

  canLevelUp(): boolean {
    return this.stats.heldSouls >= this.getLevelUpCost();
  }

  /**
   * 升级 - 消耗灵魂提升指定属性
   * @param stat - 要提升的属性名
   * @returns 是否升级成功
   */
  levelUp(stat: keyof PlayerStats): boolean {
    if (!this.canLevelUp()) return false;
    if (!['vitality', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith'].includes(stat as string)) {
      return false;
    }

    this.stats.heldSouls -= this.getLevelUpCost();
    this.stats.level++;
    (this.stats as any)[stat]++;

    // 重新计算派生属性
    this.stats.maxHP = 400 + this.stats.vitality * 30;
    this.stats.maxStamina = 80 + this.stats.endurance * 5;
    this.stats.maxEquipLoad = 40 + this.stats.endurance * 2;

    this.maxHP = this.stats.maxHP;
    this.hp = this.maxHP;

    return true;
  }
}
