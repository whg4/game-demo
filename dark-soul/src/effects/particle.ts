import type { Vector2 } from '../types';
import type { Camera } from '../core/camera';
import { vec2FromAngle, vec2Scale, vec2Add } from '../utils/math';
import { randomFloat } from '../utils/random';

interface Particle {
  position: Vector2;
  velocity: Vector2;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity: number;
}

/** 粒子系统 — 通用粒子发射/更新/渲染，支持火焰/治愈/攻击等效果 */
export class ParticleSystem {
  particles: Particle[] = [];
  maxParticles: number = 500;

  emit(config: {
    position: Vector2;
    count: number;
    speed: { min: number; max: number };
    angle: { min: number; max: number };
    life: { min: number; max: number };
    size: { min: number; max: number };
    color: string | string[];
    gravity?: number;
  }): void {
    for (let i = 0; i < config.count; i++) {
      if (this.particles.length >= this.maxParticles) break;

      const angle = randomFloat(config.angle.min, config.angle.max);
      const speed = randomFloat(config.speed.min, config.speed.max);
      const dir = vec2FromAngle(angle);
      const color = Array.isArray(config.color)
        ? config.color[Math.floor(Math.random() * config.color.length)]
        : config.color;

      this.particles.push({
        position: { ...config.position },
        velocity: vec2Scale(dir, speed),
        life: randomFloat(config.life.min, config.life.max),
        maxLife: randomFloat(config.life.min, config.life.max),
        size: randomFloat(config.size.min, config.size.max),
        color,
        alpha: 1,
        gravity: config.gravity ?? 0,
      });
    }
  }

  update(deltaTime: number): void {
    const dt = deltaTime / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= deltaTime;
      p.alpha = Math.max(0, p.life / p.maxLife);

      p.velocity.y += p.gravity * dt;
      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    for (const p of this.particles) {
      const screen = camera.worldToScreen(p.position);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(
        screen.x - p.size / 2,
        screen.y - p.size / 2,
        p.size,
        p.size
      );
    }
    ctx.globalAlpha = 1;
  }

  // ── 预设效果 ──

  emitBlood(position: Vector2, direction: Vector2): void {
    const angle = Math.atan2(direction.y, direction.x);
    this.emit({
      position,
      count: 12,
      speed: { min: 60, max: 180 },
      angle: { min: angle - 0.8, max: angle + 0.8 },
      life: { min: 200, max: 500 },
      size: { min: 2, max: 5 },
      color: ['#8b0000', '#cc2222', '#aa0000', '#660000'],
      gravity: 300,
    });
  }

  emitSparks(position: Vector2): void {
    this.emit({
      position,
      count: 8,
      speed: { min: 40, max: 120 },
      angle: { min: 0, max: Math.PI * 2 },
      life: { min: 100, max: 300 },
      size: { min: 1, max: 3 },
      color: ['#ffcc44', '#ff8800', '#ffffff'],
      gravity: 100,
    });
  }

  emitSoulOrb(position: Vector2): void {
    this.emit({
      position,
      count: 6,
      speed: { min: 10, max: 30 },
      angle: { min: -Math.PI, max: 0 },
      life: { min: 500, max: 1000 },
      size: { min: 2, max: 4 },
      color: ['#dda520', '#ffcc44', '#ffe088'],
      gravity: -50,
    });
  }

  emitHealEffect(position: Vector2): void {
    this.emit({
      position,
      count: 10,
      speed: { min: 20, max: 60 },
      angle: { min: -Math.PI, max: 0 },
      life: { min: 400, max: 800 },
      size: { min: 2, max: 4 },
      color: ['#44cc44', '#88ff88', '#22aa22'],
      gravity: -80,
    });
  }

  clear(): void {
    this.particles.length = 0;
  }
}
