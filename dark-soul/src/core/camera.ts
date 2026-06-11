import type { Vector2, Rect } from '../types';
import { clamp } from '../utils/math';

/**
 * 2D 摄像机 — 平滑跟随目标，支持世界/屏幕坐标转换、视口边界限制和震动效果。
 */
export class Camera {
  /** 摄像机当前世界坐标（左上角） */
  position: Vector2 = { x: 0, y: 0 };
  /** 跟随目标坐标 */
  target: Vector2 = { x: 0, y: 0 };
  /** 视口宽度（像素） */
  viewportWidth: number;
  /** 视口高度（像素） */
  viewportHeight: number;

  /** 跟随平滑系数（0-1，越小越平滑） */
  smoothing: number = 0.1;
  /** 世界边界限制（摄像机不会超出此范围） */
  bounds: Rect | null = null;

  // 震动效果
  private shakeIntensity: number = 0;
  private shakeDuration: number = 0;
  private shakeTimer: number = 0;
  private shakeOffset: Vector2 = { x: 0, y: 0 };

  /** @param viewportWidth 视口宽度 @param viewportHeight 视口高度 */
  constructor(viewportWidth: number, viewportHeight: number) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
  }

  /** 设置跟随目标（世界坐标），摄像机自动居中 */
  follow(target: Vector2): void {
    this.target = {
      x: target.x - this.viewportWidth / 2,
      y: target.y - this.viewportHeight / 2,
    };
  }

  /** 每帧更新：平滑跟随 + 边界限制 + 震动衰减 */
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

  /** 设置摄像机移动边界 */
  setBounds(bounds: Rect): void {
    this.bounds = { ...bounds };
  }

  /** 世界坐标 → 屏幕坐标（含震动偏移） */
  worldToScreen(worldPos: Vector2): Vector2 {
    return {
      x: worldPos.x - this.position.x + this.shakeOffset.x,
      y: worldPos.y - this.position.y + this.shakeOffset.y,
    };
  }

  /** 屏幕坐标 → 世界坐标（含震动偏移） */
  screenToWorld(screenPos: Vector2): Vector2 {
    return {
      x: screenPos.x + this.position.x - this.shakeOffset.x,
      y: screenPos.y + this.position.y - this.shakeOffset.y,
    };
  }

  /** 触发屏幕震动 @param intensity 震动强度（像素）@param duration 持续时间（ms） */
  shake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }
}
