import { Entity } from './entity';
import type { Player } from './player';
import type { Camera } from '../core/camera';
import type { Vector2 } from '../types';

export class Portal extends Entity {
  targetLevelId: string;
  targetSpawn: Vector2;
  private isActive: boolean = false;
  private showPrompt: boolean = false;
  private pulseTimer: number = 0;
  private particleTimer: number = 0;
  private particles: Array<{
    x: number; y: number; angle: number; dist: number;
    speed: number; life: number; maxLife: number; size: number; color: string;
  }> = [];

  constructor(
    position: Vector2,
    targetLevelId: string,
    targetSpawn: Vector2
  ) {
    super(position);
    this.targetLevelId = targetLevelId;
    this.targetSpawn = targetSpawn;
    this.collisionLayer = 'trigger';
    this.bounds = { x: 0, y: 0, width: 40, height: 40 };
    this.active = false; // 默认不可见，Boss击杀后激活
  }

  activate(): void {
    this.isActive = true;
    this.active = true;
  }

  update(deltaTime: number): void {
    if (!this.isActive) return;

    this.pulseTimer += deltaTime;
    this.particleTimer += deltaTime;

    // 产生粒子
    if (this.particleTimer > 100) {
      this.particleTimer = 0;
      const angle = Math.random() * Math.PI * 2;
      this.particles.push({
        x: 0, y: 0,
        angle,
        dist: 20 + Math.random() * 10,
        speed: 1 + Math.random() * 2,
        life: 800 + Math.random() * 400,
        maxLife: 1200,
        size: 2 + Math.random() * 3,
        color: Math.random() > 0.5 ? '#ffcc44' : '#ff8844',
      });
    }

    // 更新粒子（螺旋运动）
    const dt = deltaTime / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= deltaTime;
      p.angle += p.speed * dt * 3;
      p.dist = Math.max(0, p.dist - 10 * dt);
      p.x = Math.cos(p.angle) * p.dist;
      p.y = Math.sin(p.angle) * p.dist * 0.5 - 8;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.isActive) return;

    const screen = camera.worldToScreen(this.position);

    // 光环
    const pulse = Math.sin(this.pulseTimer / 300) * 0.2 + 0.8;
    const gradient = ctx.createRadialGradient(
      screen.x, screen.y - 8, 0,
      screen.x, screen.y - 8, 30 * pulse
    );
    gradient.addColorStop(0, 'rgba(255,200,50,0.3)');
    gradient.addColorStop(0.5, 'rgba(255,150,30,0.1)');
    gradient.addColorStop(1, 'rgba(255,100,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(screen.x - 40, screen.y - 48, 80, 80);

    // 粒子
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(screen.x + p.x - p.size / 2, screen.y + p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 中心光圈
    ctx.strokeStyle = `rgba(255,200,50,${0.4 + Math.sin(this.pulseTimer / 200) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(screen.x, screen.y - 8, 16, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 提示
    if (this.showPrompt) {
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffcc44';
      ctx.fillText('按 E 前往下一层', screen.x, screen.y + 20);
      ctx.textAlign = 'left';
    }
  }

  checkPlayerProximity(player: Player): void {
    if (!this.isActive) return;
    this.showPrompt = this.distanceTo(player) < 50;
  }

  canInteract(player: Player): boolean {
    return this.isActive && this.distanceTo(player) < 50;
  }
}
