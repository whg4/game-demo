interface ScreenHint {
  text: string;
  timer: number;
  maxTimer: number;
  color: string;
  y: number;
}

/** 屏幕提示系统 — 短暂显示在屏幕中央的操作提示文字 */
export class ScreenHintSystem {
  private hints: ScreenHint[] = [];
  private static readonly BASE_Y = 300;
  private static readonly HINT_DURATION = 2000;
  private static readonly FADE_START = 1500;

  show(text: string, color: string = '#dda520'): void {
    // 避免重复
    if (this.hints.some((h) => h.text === text)) return;

    this.hints.push({
      text,
      timer: ScreenHintSystem.HINT_DURATION,
      maxTimer: ScreenHintSystem.HINT_DURATION,
      color,
      y: ScreenHintSystem.BASE_Y - this.hints.length * 30,
    });
  }

  update(deltaTime: number): void {
    for (let i = this.hints.length - 1; i >= 0; i--) {
      this.hints[i].timer -= deltaTime;
      if (this.hints[i].timer <= 0) {
        this.hints.splice(i, 1);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number): void {
    for (let i = 0; i < this.hints.length; i++) {
      const hint = this.hints[i];
      const alpha = hint.timer > ScreenHintSystem.FADE_START
        ? 1
        : hint.timer / (ScreenHintSystem.FADE_START);

      const y = 300 + i * 30;

      ctx.globalAlpha = alpha;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 背景
      const textWidth = ctx.measureText(hint.text).width;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(width / 2 - textWidth / 2 - 12, y - 12, textWidth + 24, 24);

      // 文字
      ctx.fillStyle = hint.color;
      ctx.fillText(hint.text, width / 2, y);
    }

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }
}
