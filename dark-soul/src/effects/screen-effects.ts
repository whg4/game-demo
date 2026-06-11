interface ScreenFlash {
  color: string;
  timer: number;
  duration: number;
}

/** 屏幕特效 — 闪光（Boss 阶段转换）、暗角（低血量）、受击闪烁 */
export class ScreenEffects {
  private flash: ScreenFlash | null = null;
  private vignetteAlpha: number = 0;
  private lowHPFlash: number = 0;

  // 屏幕闪光（Boss阶段转换/受击）
  flashScreen(color: string, duration: number = 300): void {
    this.flash = { color, timer: duration, duration };
  }

  // 低HP警告（屏幕边缘红色渐变）
  setLowHPWarning(active: boolean): void {
    this.lowHPFlash = active ? 1 : 0;
  }

  update(deltaTime: number): void {
    if (this.flash) {
      this.flash.timer -= deltaTime;
      if (this.flash.timer <= 0) this.flash = null;
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // 屏幕闪光
    if (this.flash) {
      const alpha = this.flash.timer / this.flash.duration;
      ctx.fillStyle = this.flash.color.replace(')', `,${alpha * 0.4})`).replace('rgb', 'rgba');
      ctx.fillRect(0, 0, width, height);
    }

    // 低HP边缘红色警告
    if (this.lowHPFlash > 0) {
      const gradient = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.3,
        width / 2, height / 2, Math.max(width, height) * 0.7
      );
      gradient.addColorStop(0, 'rgba(100,0,0,0)');
      gradient.addColorStop(1, `rgba(150,0,0,${this.lowHPFlash * 0.3})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
  }
}
