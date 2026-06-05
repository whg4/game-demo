import type { Vector2, Rect } from '../types';
import { clamp } from '../utils/math';

export class Camera {
  position: Vector2 = { x: 0, y: 0 };
  target: Vector2 = { x: 0, y: 0 };
  viewportWidth: number;
  viewportHeight: number;

  smoothing: number = 0.1;
  bounds: Rect | null = null;

  // 震动效果
  private shakeIntensity: number = 0;
  private shakeDuration: number = 0;
  private shakeTimer: number = 0;
  private shakeOffset: Vector2 = { x: 0, y: 0 };

  constructor(viewportWidth: number, viewportHeight: number) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
  }

  follow(target: Vector2): void {
    this.target = {
      x: target.x - this.viewportWidth / 2,
      y: target.y - this.viewportHeight / 2,
    };
  }

  update(deltaTime: number): void {
    const dt = clamp(deltaTime / 16.67, 0, 1);
    this.position.x += (this.target.x - this.position.x) * this.smoothing * dt;
    this.position.y += (this.target.y - this.position.y) * this.smoothing * dt;

    if (this.bounds) {
      this.position.x = clamp(
        this.position.x,
        this.bounds.x,
        this.bounds.x + this.bounds.width - this.viewportWidth
      );
      this.position.y = clamp(
        this.position.y,
        this.bounds.y,
        this.bounds.y + this.bounds.height - this.viewportHeight
      );
    }

    // 更新震动
    if (this.shakeTimer > 0) {
      this.shakeTimer -= deltaTime;
      const t = this.shakeTimer / this.shakeDuration;
      const intensity = this.shakeIntensity * t;
      this.shakeOffset.x = (Math.random() - 0.5) * 2 * intensity;
      this.shakeOffset.y = (Math.random() - 0.5) * 2 * intensity;
    } else {
      this.shakeOffset.x = 0;
      this.shakeOffset.y = 0;
    }
  }

  setBounds(bounds: Rect): void {
    this.bounds = { ...bounds };
  }

  worldToScreen(worldPos: Vector2): Vector2 {
    return {
      x: worldPos.x - this.position.x + this.shakeOffset.x,
      y: worldPos.y - this.position.y + this.shakeOffset.y,
    };
  }

  screenToWorld(screenPos: Vector2): Vector2 {
    return {
      x: screenPos.x + this.position.x - this.shakeOffset.x,
      y: screenPos.y + this.position.y - this.shakeOffset.y,
    };
  }

  shake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }
}
