import { Entity } from './entity';
import type { Player } from './player';
import type { GameEngine } from '../core/engine';
import type { Vector2 } from '../types';

export class Bonfire extends Entity {
  bonfireId: string;
  name: string;
  isActivated: boolean = false;
  interactRange: number = 50;

  // 火焰动画
  private flameTimer: number = 0;
  private flameParticles: Array<{
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; size: number; color: string;
  }> = [];

  // 互动提示
  private showPrompt: boolean = false;

  constructor(position: Vector2, id: string, name: string) {
    super(position);
    this.bonfireId = id;
    this.name = name;
    this.collisionLayer = 'trigger';
    this.bounds = { x: 0, y: 0, width: 32, height: 32 };
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    this.flameTimer += deltaTime;
    this.updateFlameParticles(deltaTime);
    this.spawnFlameParticle();
  }

  render(ctx: CanvasRenderingContext2D, camera: import('../core/camera').Camera): void {
    if (!this.active) return;
    const screen = camera.worldToScreen(this.position);

    // 篝火底座
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.ellipse(screen.x, screen.y + 8, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 木柴
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screen.x - 10, screen.y + 4);
    ctx.lineTo(screen.x + 10, screen.y - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(screen.x + 10, screen.y + 4);
    ctx.lineTo(screen.x - 10, screen.y - 4);
    ctx.stroke();

    // 火焰粒子
    for (const p of this.flameParticles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(screen.x + p.x - p.size / 2, screen.y + p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 光晕效果
    const gradient = ctx.createRadialGradient(
      screen.x, screen.y - 8, 0,
      screen.x, screen.y - 8, 60
    );
    gradient.addColorStop(0, 'rgba(255,150,50,0.15)');
    gradient.addColorStop(1, 'rgba(255,100,20,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(screen.x - 60, screen.y - 68, 120, 120);

    // 名称
    if (this.isActivated) {
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#dda520';
      ctx.fillText(this.name, screen.x, screen.y - 24);
      ctx.textAlign = 'left';
    }

    // 互动提示
    if (this.showPrompt) {
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText('按 E 互动', screen.x, screen.y + 24);
      ctx.textAlign = 'left';
    }
  }

  protected getPlaceholderColor(): string {
    return '#ff8844';
  }

  // 检查玩家是否在互动范围内
  checkPlayerProximity(player: Player): void {
    this.showPrompt = this.distanceTo(player) < this.interactRange;
  }

  // 互动
  interact(player: Player, engine: GameEngine): void {
    if (this.distanceTo(player) > this.interactRange) return;

    if (!this.isActivated) {
      this.isActivated = true;
    }

    this.rest(player, engine);
  }

  // 休息
  rest(player: Player, engine: GameEngine): void {
    // 完全恢复
    player.hp = player.maxHP;
    player.stamina = player.stats.maxStamina;
    player.isExhausted = false;

    // 设置重生点
    player.respawnPoint = { ...this.position };

    // 重置所有敌人
    for (const entity of engine.entities) {
      if (entity.collisionLayer === 'enemy' && entity.isDead()) {
        entity.hp = entity.maxHP;
        entity.active = true;
        entity.state = 'idle';
      }
    }

    engine.audio.playSFX('bonfire');
    engine.particles.emitHealEffect(player.position);
  }

  private spawnFlameParticle(): void {
    if (this.flameParticles.length > 30) return;
    if (Math.random() > 0.3) return;

    const colors = ['#ff6600', '#ff8800', '#ffaa00', '#ffcc22', '#ffffff'];
    this.flameParticles.push({
      x: (Math.random() - 0.5) * 8,
      y: -8,
      vx: (Math.random() - 0.5) * 15,
      vy: -30 - Math.random() * 40,
      life: 400 + Math.random() * 300,
      maxLife: 400 + Math.random() * 300,
      size: 2 + Math.random() * 3,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  private updateFlameParticles(deltaTime: number): void {
    const dt = deltaTime / 1000;
    for (let i = this.flameParticles.length - 1; i >= 0; i--) {
      const p = this.flameParticles[i];
      p.life -= deltaTime;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size *= 0.99;
      if (p.life <= 0 || p.size < 0.5) {
        this.flameParticles.splice(i, 1);
      }
    }
  }
}
