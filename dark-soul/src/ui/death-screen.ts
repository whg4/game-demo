/** 死亡界面 — 渐入黑屏 + 文字 + 重生提示 */
export class DeathScreen {
  private alpha: number = 0;
  private textAlpha: number = 0;
  private respawnAlpha: number = 0;
  private timer: number = 0;
  private isActive: boolean = false;
  private respawnCallback: (() => void) | null = null;

  trigger(respawnCallback: () => void): void {
    this.isActive = true;
    this.alpha = 0;
    this.textAlpha = 0;
    this.respawnAlpha = 0;
    this.timer = 0;
    this.respawnCallback = respawnCallback;
  }

  get active(): boolean {
    return this.isActive;
  }

  update(deltaTime: number): void {
    if (!this.isActive) return;

    this.timer += deltaTime;

    // 红色遮罩渐入 (0~800ms)
    if (this.timer < 800) {
      this.alpha = this.timer / 800;
    } else {
      this.alpha = 1;
    }

    // 文字渐入 (400~1200ms)
    if (this.timer > 400 && this.timer < 1200) {
      this.textAlpha = (this.timer - 400) / 800;
    } else if (this.timer >= 1200) {
      this.textAlpha = 1;
    }

    // 重生提示 (2000ms后)
    if (this.timer > 2000) {
      this.respawnAlpha = Math.min(1, (this.timer - 2000) / 500);
    }

    // 3秒后自动重生
    if (this.timer > 3000) {
      this.isActive = false;
      this.respawnCallback?.();
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;

    // 红色渐变遮罩
    ctx.fillStyle = `rgba(80, 0, 0, ${this.alpha * 0.7})`;
    ctx.fillRect(0, 0, width, height);

    // YOU DIED
    if (this.textAlpha > 0) {
      ctx.globalAlpha = this.textAlpha;
      ctx.font = 'bold 64px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 文字描边
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText('YOU DIED', width / 2, height / 2 - 20);

      // 文字主体
      ctx.fillStyle = '#cc2222';
      ctx.fillText('YOU DIED', width / 2, height / 2 - 20);
    }

    // 重生提示
    if (this.respawnAlpha > 0) {
      ctx.globalAlpha = this.respawnAlpha;
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#aa8866';
      ctx.fillText('在篝火重生中...', width / 2, height / 2 + 40);
    }

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }
}
