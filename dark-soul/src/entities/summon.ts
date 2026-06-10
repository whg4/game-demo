import { Entity } from './entity';
import { Enemy } from './enemy';
import type { Vector2, EnemyData } from '../types';
import type { GameEngine } from '../core/engine';
import enemiesData from '../data/enemies.json';

/**
 * 召唤符实体 - 人形态下出现在Boss房门前的白色符文。
 * 玩家交互后召唤NPC白灵协战。
 */
export class SummonSign extends Entity {
  signId: string;
  summonDataId: string;
  targetBossId: string;
  isUsed: boolean = false;
  interactRange: number = 40;
  private pulseTimer: number = 0;

  constructor(position: Vector2, signId: string, summonDataId: string, targetBossId: string) {
    super(position);
    this.signId = signId;
    this.summonDataId = summonDataId;
    this.targetBossId = targetBossId;
    this.collisionLayer = 'trigger';
    this.bounds = { x: -12, y: -12, width: 24, height: 24 };
  }

  setUsedState(used: boolean): void {
    if (used) {
      this.isUsed = true;
      this.active = false;
    }
  }

  /** 仅在人形态下可见 */
  checkPlayerProximity(player: Entity): boolean {
    return this.distanceTo(player) < this.interactRange;
  }

  summon(engine: GameEngine, player: Entity): void {
    if (this.isUsed) return;
    this.isUsed = true;
    this.active = false;

    // 查找敌人数据作为NPC基础数据
    const npcData = (enemiesData as unknown as EnemyData[]).find((e) => e.id === this.summonDataId);
    if (!npcData) {
      console.warn(`Summon data not found: ${this.summonDataId}`);
      return;
    }

    // 创建召唤NPC（作为友方实体）
    const npc = new SummonedNPC(
      { x: this.position.x + 20, y: this.position.y },
      npcData,
      this.targetBossId
    );
    engine.addEntity(npc);

    engine.audio.playSFX('bonfire');
    engine.screenHints.show(`召唤了白灵: ${npcData.name}`, '#aaccff');
    engine.camera.shake(3, 150);
  }

  update(dt: number): void {
    this.pulseTimer += dt;
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (this.isUsed) return;

    const screen = camera.worldToScreen(this.position);

    // 白色符文脉动效果
    const pulse = 0.6 + 0.4 * Math.sin(this.pulseTimer * 0.003);
    const radius = 12 + 2 * Math.sin(this.pulseTimer * 0.004);

    // 外圈光晕
    ctx.fillStyle = `rgba(200, 220, 255, ${0.15 * pulse})`;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, radius + 8, 0, Math.PI * 2);
    ctx.fill();

    // 符文主体
    ctx.fillStyle = `rgba(220, 230, 255, ${0.7 * pulse})`;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // 符文图案（简化为十字）
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(screen.x, screen.y - 6);
    ctx.lineTo(screen.x, screen.y + 6);
    ctx.moveTo(screen.x - 6, screen.y);
    ctx.lineTo(screen.x + 6, screen.y);
    ctx.stroke();
  }
}

/**
 * 召唤NPC白灵 - 友方战斗单位。
 * 跟随玩家并攻击附近的敌人。
 */
export class SummonedNPC extends Entity {
  npcData: EnemyData;
  targetBossId: string;
  private attackCooldown: number = 0;
  private attackCooldownMax: number = 1200;
  private followRange: number = 80;
  private attackRange: number = 40;
  private moveSpeed: number = 120;
  private alive: boolean = true;
  private lifetime: number = 300000; // 5分钟后消失
  private damageFlash: number = 0;

  constructor(position: Vector2, npcData: EnemyData, targetBossId: string) {
    super(position);
    this.npcData = npcData;
    this.targetBossId = targetBossId;
    this.collisionLayer = 'player'; // 与玩家同层，不互相碰撞
    this.bounds = { x: -10, y: -10, width: 20, height: 20 };
    this.maxHP = npcData.baseHP * 1.5; // 召唤NPC更肉
    this.hp = this.maxHP;
  }

  takeDamage(amount: number, _source?: Entity): void {
    this.hp -= amount;
    this.damageFlash = 150;
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.active = false;
    }
  }

  isDead(): boolean {
    return !this.alive;
  }

  update(dt: number): void {
    if (!this.alive || !this.engine) return;

    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.active = false;
      return;
    }

    if (this.damageFlash > 0) this.damageFlash -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    const player = this.engine.getPlayer();
    if (!player) return;

    // 寻找最近的敌人
    let nearestEnemy: Enemy | null = null;
    let nearestDist = Infinity;
    for (const entity of this.engine.entities) {
      if (entity instanceof Enemy && entity.active && !entity.isDead()) {
        const dist = this.distanceTo(entity);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestEnemy = entity;
        }
      }
    }

    // 优先攻击Boss，其次最近敌人
    const boss = this.engine.entities.find(
      e => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
    ) as Enemy | undefined;
    const target = boss && this.distanceTo(boss) < 300 ? boss : nearestEnemy;

    if (target && nearestDist < 200) {
      // 向敌人移动
      const dx = target.position.x - this.position.x;
      const dy = target.position.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > this.attackRange) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.position.x += nx * this.moveSpeed * dt / 1000;
        this.position.y += ny * this.moveSpeed * dt / 1000;
      } else if (this.attackCooldown <= 0) {
        // 攻击
        const damage = Math.floor(this.npcData.damage * 0.8);
        target.takeDamage(damage, this);
        this.attackCooldown = this.attackCooldownMax;
        this.engine.audio.playSFX('hit');
      }
    } else {
      // 跟随玩家
      const dx = player.position.x - this.position.x;
      const dy = player.position.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > this.followRange) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.position.x += nx * this.moveSpeed * dt / 1000;
        this.position.y += ny * this.moveSpeed * dt / 1000;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (!this.alive) return;

    const screen = camera.worldToScreen(this.position);

    // 白灵外观（蓝白色调）
    ctx.fillStyle = this.damageFlash > 0 ? '#ffffff' : '#aaccff';
    ctx.fillRect(screen.x - 10, screen.y - 10, 20, 20);

    // 白灵光晕
    ctx.fillStyle = 'rgba(180, 200, 255, 0.2)';
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, 16, 0, Math.PI * 2);
    ctx.fill();

    // HP条
    const hpRatio = this.hp / this.maxHP;
    ctx.fillStyle = '#333';
    ctx.fillRect(screen.x - 12, screen.y - 18, 24, 3);
    ctx.fillStyle = '#4488cc';
    ctx.fillRect(screen.x - 12, screen.y - 18, 24 * hpRatio, 3);
  }
}
