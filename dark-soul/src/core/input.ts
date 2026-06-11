import type { Vector2 } from '../types';
import type { Camera } from './camera';

/** 输入管理器 — 键盘按键状态、鼠标位置、按帧检测 */
export class InputManager {
  private keysDown: Set<string> = new Set();
  private keysPressed: Set<string> = new Set();
  private keysReleased: Set<string> = new Set();

  private mousePosition: Vector2 = { x: 0, y: 0 };
  private mouseButtons: Set<number> = new Set();
  private mousePressed: Set<number> = new Set();

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (!this.keysDown.has(e.code)) {
        this.keysPressed.add(e.code);
      }
      this.keysDown.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
      this.keysReleased.add(e.code);
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mousePosition.x = e.clientX - rect.left;
      this.mousePosition.y = e.clientY - rect.top;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (!this.mouseButtons.has(e.button)) {
        this.mousePressed.add(e.button);
      }
      this.mouseButtons.add(e.button);
    });

    canvas.addEventListener('mouseup', (e) => {
      this.mouseButtons.delete(e.button);
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  lateUpdate(): void {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mousePressed.clear();
  }

  isKeyDown(key: string): boolean {
    return this.keysDown.has(key);
  }

  isKeyPressed(key: string): boolean {
    return this.keysPressed.has(key);
  }

  isKeyReleased(key: string): boolean {
    return this.keysReleased.has(key);
  }

  isMouseDown(button: number = 0): boolean {
    return this.mouseButtons.has(button);
  }

  isMousePressed(button: number = 0): boolean {
    return this.mousePressed.has(button);
  }

  getMousePosition(): Vector2 {
    return { ...this.mousePosition };
  }

  getMouseWorldPosition(camera: Camera): Vector2 {
    return camera.screenToWorld(this.mousePosition);
  }
}
