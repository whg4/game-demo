/** 暂停菜单 — 继续/设置/返回主菜单 */
export class PauseMenu {
  isActive: boolean = false;
  private selectedOption: number = 0;
  private options = ['继续游戏', '设置', '返回主菜单'];

  onResume: (() => void) | null = null;
  onReturnToMenu: (() => void) | null = null;

  // 设置
  private showSettings: boolean = false;
  private selectedSetting: number = 0;
  private settings = ['音乐音量', '音效音量'];
  musicVolume: number = 0.5;
  sfxVolume: number = 0.7;

  open(): void {
    this.isActive = true;
    this.selectedOption = 0;
    this.showSettings = false;
  }

  close(): void {
    this.isActive = false;
    this.showSettings = false;
  }

  update(input: import('../core/input').InputManager): void {
    if (!this.isActive) return;

    if (this.showSettings) {
      this.updateSettings(input);
      return;
    }

    if (input.isKeyPressed('Escape')) {
      this.close();
      this.onResume?.();
      return;
    }
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedOption = (this.selectedOption - 1 + this.options.length) % this.options.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedOption = (this.selectedOption + 1) % this.options.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      this.selectOption();
    }
  }

  private selectOption(): void {
    switch (this.selectedOption) {
      case 0: // 继续
        this.close();
        this.onResume?.();
        break;
      case 1: // 设置
        this.showSettings = true;
        this.selectedSetting = 0;
        break;
      case 2: // 返回主菜单
        this.close();
        this.onReturnToMenu?.();
        break;
    }
  }

  private updateSettings(input: import('../core/input').InputManager): void {
    if (input.isKeyPressed('Escape')) {
      this.showSettings = false;
      return;
    }
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedSetting = (this.selectedSetting - 1 + this.settings.length) % this.settings.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedSetting = (this.selectedSetting + 1) % this.settings.length;
    }
    if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')) {
      if (this.selectedSetting === 0) this.musicVolume = Math.max(0, this.musicVolume - 0.1);
      if (this.selectedSetting === 1) this.sfxVolume = Math.max(0, this.sfxVolume - 0.1);
    }
    if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
      if (this.selectedSetting === 0) this.musicVolume = Math.min(1, this.musicVolume + 0.1);
      if (this.selectedSetting === 1) this.sfxVolume = Math.min(1, this.sfxVolume + 0.1);
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;

    // 半透明遮罩
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, width, height);

    const panelW = 360;
    const panelH = 300;
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    // 面板
    ctx.fillStyle = '#1a1510';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // 标题
    ctx.font = 'bold 22px serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText('暂停', width / 2, panelY + 35);

    if (this.showSettings) {
      this.renderSettings(ctx, panelX, panelY + 50, panelW, panelH - 50);
    } else {
      this.renderOptions(ctx, panelX, panelY + 50, panelW, panelH - 50);
    }

    ctx.textAlign = 'left';
  }

  private renderOptions(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    for (let i = 0; i < this.options.length; i++) {
      const oy = y + 50 + i * 50;
      const isSelected = i === this.selectedOption;

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 40, oy - 18, w - 80, 36);
      }

      ctx.font = isSelected ? 'bold 18px serif' : '17px serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#886644';
      ctx.textAlign = 'center';
      ctx.fillText(this.options[i], x + w / 2, oy + 5);
    }

    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('Esc 返回游戏', x + w / 2, y + h - 15);
  }

  private renderSettings(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('← Esc 返回', x + 20, y + 15);

    for (let i = 0; i < this.settings.length; i++) {
      const sy = y + 50 + i * 50;
      const isSelected = i === this.selectedSetting;
      const value = i === 0 ? this.musicVolume : this.sfxVolume;

      ctx.font = isSelected ? 'bold 16px sans-serif' : '15px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(this.settings[i], x + 30, sy + 5);

      // 音量条
      const barX = x + w - 160;
      const barW = 100;
      ctx.fillStyle = '#333';
      ctx.fillRect(barX, sy - 2, barW, 16);
      ctx.fillStyle = isSelected ? '#cc8822' : '#666';
      ctx.fillRect(barX, sy - 2, barW * value, 16);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, sy - 2, barW, 16);

      ctx.fillStyle = '#fff';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(value * 100)}%`, x + w - 30, sy + 5);
    }

    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText('← → 调节音量  Esc 返回', x + w / 2, y + h - 15);
  }
}
