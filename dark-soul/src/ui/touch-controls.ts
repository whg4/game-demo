/**
 * 移动端触屏控制系统
 * 提供虚拟摇杆（左侧）和动作按钮（右侧）
 */
export class TouchControls {
  isActive: boolean = false;

  // 虚拟摇杆
  private joystickCenter: { x: number; y: number } = { x: 0, y: 0 };
  private joystickPos: { x: number; y: number } = { x: 0, y: 0 };
  private joystickRadius: number = 60;
  private joystickActive: boolean = false;
  private joystickTouchId: number = -1;

  // 移动方向（-1 到 1）
  moveX: number = 0;
  moveY: number = 0;

  // 按钮状态
  attackPressed: boolean = false;
  dodgePressed: boolean = false;
  blockPressed: boolean = false;
  interactPressed: boolean = false;

  // 按钮位置
  private buttons: Array<{
    id: string;
    x: number; y: number;
    radius: number;
    label: string;
    pressed: boolean;
    touchId: number;
  }> = [];

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.isActive = 'ontouchstart' in window;

    if (this.isActive) {
      this.setupButtons();
      canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false });
      canvas.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
      canvas.addEventListener('touchend', this.onTouchEnd.bind(this), { passive: false });
      canvas.addEventListener('touchcancel', this.onTouchEnd.bind(this), { passive: false });
    }
  }

  private setupButtons(): void {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 摇杆中心（左下角）
    this.joystickCenter = { x: 120, y: h - 120 };

    // 按钮（右下角）
    this.buttons = [
      { id: 'attack', x: w - 100, y: h - 100, radius: 35, label: '⚔', pressed: false, touchId: -1 },
      { id: 'dodge', x: w - 180, y: h - 80, radius: 30, label: '💨', pressed: false, touchId: -1 },
      { id: 'block', x: w - 60, y: h - 180, radius: 30, label: '🛡', pressed: false, touchId: -1 },
      { id: 'interact', x: w - 140, y: h - 160, radius: 25, label: 'E', pressed: false, touchId: -1 },
    ];
  }

  private onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      const x = touch.clientX * (this.canvas.width / this.canvas.clientWidth);
      const y = touch.clientY * (this.canvas.height / this.canvas.clientHeight);

      // 检查摇杆区域
      const dx = x - this.joystickCenter.x;
      const dy = y - this.joystickCenter.y;
      if (Math.sqrt(dx * dx + dy * dy) < this.joystickRadius * 2 && !this.joystickActive) {
        this.joystickActive = true;
        this.joystickTouchId = touch.identifier;
        this.joystickPos = { x, y };
        this.updateJoystick(x, y);
        continue;
      }

      // 检查按钮区域
      for (const btn of this.buttons) {
        const bdx = x - btn.x;
        const bdy = y - btn.y;
        if (Math.sqrt(bdx * bdx + bdy * bdy) < btn.radius * 1.5) {
          btn.pressed = true;
          btn.touchId = touch.identifier;
          this.updateButtonState(btn.id, true);
          break;
        }
      }
    }
  }

  private onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      const x = touch.clientX * (this.canvas.width / this.canvas.clientWidth);
      const y = touch.clientY * (this.canvas.height / this.canvas.clientHeight);

      if (touch.identifier === this.joystickTouchId) {
        this.updateJoystick(x, y);
      }
    }
  }

  private onTouchEnd(e: TouchEvent): void {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      if (touch.identifier === this.joystickTouchId) {
        this.joystickActive = false;
        this.joystickTouchId = -1;
        this.moveX = 0;
        this.moveY = 0;
        continue;
      }

      for (const btn of this.buttons) {
        if (touch.identifier === btn.touchId) {
          btn.pressed = false;
          btn.touchId = -1;
          this.updateButtonState(btn.id, false);
          break;
        }
      }
    }
  }

  private updateJoystick(x: number, y: number): void {
    const dx = x - this.joystickCenter.x;
    const dy = y - this.joystickCenter.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = this.joystickRadius;

    if (dist > maxDist) {
      this.moveX = dx / dist;
      this.moveY = dy / dist;
      this.joystickPos = {
        x: this.joystickCenter.x + (dx / dist) * maxDist,
        y: this.joystickCenter.y + (dy / dist) * maxDist,
      };
    } else {
      this.moveX = dx / maxDist;
      this.moveY = dy / maxDist;
      this.joystickPos = { x, y };
    }
  }

  private updateButtonState(id: string, pressed: boolean): void {
    switch (id) {
      case 'attack': this.attackPressed = pressed; break;
      case 'dodge': this.dodgePressed = pressed; break;
      case 'block': this.blockPressed = pressed; break;
      case 'interact': this.interactPressed = pressed; break;
    }
  }

  /** 渲染触屏控件 */
  render(ctx: CanvasRenderingContext2D): void {
    if (!this.isActive) return;

    ctx.globalAlpha = 0.35;

    // 摇杆底座
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(this.joystickCenter.x, this.joystickCenter.y, this.joystickRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 摇杆手柄
    ctx.fillStyle = this.joystickActive ? '#888' : '#555';
    ctx.beginPath();
    ctx.arc(this.joystickPos.x, this.joystickPos.y, 25, 0, Math.PI * 2);
    ctx.fill();

    // 按钮
    for (const btn of this.buttons) {
      ctx.fillStyle = btn.pressed ? '#aa6622' : '#444';
      ctx.beginPath();
      ctx.arc(btn.x, btn.y, btn.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#777';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ddd';
      ctx.font = `${btn.radius * 0.8}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x, btn.y);
    }

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /** 重置所有状态（每帧调用后重置瞬时状态） */
  resetFrameState(): void {
    // 按钮的 pressed 状态在 touchend 中处理
    // 摇杆的 moveX/moveY 在 touchend 中重置
  }
}
