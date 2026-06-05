import type { Player } from '../entities/player';
import type { InputManager } from '../core/input';

export class BonfireUI {
  isActive: boolean = false;
  private selectedOption: number = 0;
  private options = ['休息', '升级', '传送', '离开'];

  // 升级子菜单
  private showUpgrade: boolean = false;
  private selectedStat: number = 0;
  private stats = ['生命力', '持久力', '力气', '敏捷', '智力', '信仰'];
  private statKeys = ['vitality', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith'] as const;

  onRest: (() => void) | null = null;

  open(): void {
    this.isActive = true;
    this.selectedOption = 0;
    this.showUpgrade = false;
  }

  close(): void {
    this.isActive = false;
    this.showUpgrade = false;
  }

  update(input: InputManager, player: Player): void {
    if (!this.isActive) return;

    if (input.isKeyPressed('Escape')) {
      if (this.showUpgrade) {
        this.showUpgrade = false;
      } else {
        this.close();
      }
      return;
    }

    if (this.showUpgrade) {
      this.updateUpgrade(input, player);
      return;
    }

    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedOption = (this.selectedOption - 1 + this.options.length) % this.options.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedOption = (this.selectedOption + 1) % this.options.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      this.selectOption(player);
    }
  }

  private selectOption(player: Player): void {
    switch (this.selectedOption) {
      case 0: // 休息
        this.onRest?.();
        this.close();
        break;
      case 1: // 升级
        this.showUpgrade = true;
        this.selectedStat = 0;
        break;
      case 2: // 传送（暂未实现）
        break;
      case 3: // 离开
        this.close();
        break;
    }
  }

  private updateUpgrade(input: InputManager, player: Player): void {
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedStat = (this.selectedStat - 1 + this.stats.length) % this.stats.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedStat = (this.selectedStat + 1) % this.stats.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      const key = this.statKeys[this.selectedStat];
      player.levelUp(key as any);
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number, player: Player): void {
    if (!this.isActive) return;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, width, height);

    const panelW = 500;
    const panelH = 400;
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
    ctx.fillText('篝火', width / 2, panelY + 35);

    // 装饰线
    ctx.strokeStyle = '#553311';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(panelX + 20, panelY + 48);
    ctx.lineTo(panelX + panelW - 20, panelY + 48);
    ctx.stroke();

    if (this.showUpgrade) {
      this.renderUpgradeMenu(ctx, panelX, panelY + 60, panelW, panelH - 60, player);
    } else {
      this.renderMainMenu(ctx, panelX, panelY + 60, panelW, panelH - 60);
    }

    ctx.textAlign = 'left';
  }

  private renderMainMenu(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    for (let i = 0; i < this.options.length; i++) {
      const oy = y + 40 + i * 50;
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
    ctx.fillText('↑↓ 选择  Enter 确认  Esc 关闭', x + w / 2, y + h - 15);
  }

  private renderUpgradeMenu(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    player: Player
  ): void {
    // 返回提示
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('← Esc 返回', x + 20, y + 15);

    // 灵魂数
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#dda520';
    ctx.textAlign = 'right';
    ctx.fillText(`灵魂: ${player.stats.heldSouls}`, x + w - 20, y + 15);

    // 等级
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cc8822';
    ctx.fillText(`等级: ${player.stats.level}  (升级需要 ${player.getLevelUpCost()} 灵魂)`, x + w / 2, y + 40);

    // 属性列表
    const statStartY = y + 65;
    for (let i = 0; i < this.stats.length; i++) {
      const sy = statStartY + i * 40;
      const isSelected = i === this.selectedStat;
      const key = this.statKeys[i];
      const currentVal = (player.stats as any)[key] as number;

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 20, sy - 10, w - 40, 32);
      }

      // 属性名
      ctx.font = isSelected ? 'bold 15px sans-serif' : '14px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(this.stats[i], x + 30, sy + 8);

      // 当前值
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${currentVal}`, x + w - 80, sy + 8);

      // 升级预览
      if (isSelected && player.canLevelUp()) {
        ctx.fillStyle = '#66aa66';
        ctx.fillText(`→ ${currentVal + 1}`, x + w - 30, sy + 8);
      }
    }

    // 提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择属性  Enter 升级  Esc 返回', x + w / 2, y + h - 15);
  }
}
