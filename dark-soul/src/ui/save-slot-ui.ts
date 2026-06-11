import type { InputManager } from '../core/input';
import type { SaveSystem } from '../systems/save';

/** 存档槽位选择界面 — 3 个存档槽位的保存/加载选择 */
export class SaveSlotUI {
  isActive: boolean = false;
  private selectedSlot: number = 0;
  private mode: 'save' | 'load' = 'load';
  private slotCount: number = 3;

  onSelect: ((slot: number) => void) | null = null;
  onCancel: (() => void) | null = null;

  private saveSystem: SaveSystem;

  constructor(saveSystem: SaveSystem) {
    this.saveSystem = saveSystem;
  }

  open(mode: 'save' | 'load'): void {
    this.isActive = true;
    this.mode = mode;
    this.selectedSlot = 0;
  }

  close(): void {
    this.isActive = false;
  }

  getMode(): 'save' | 'load' {
    return this.mode;
  }

  update(input: InputManager): void {
    if (!this.isActive) return;

    if (input.isKeyPressed('Escape')) {
      this.close();
      this.onCancel?.();
      return;
    }
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedSlot = (this.selectedSlot - 1 + this.slotCount) % this.slotCount;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedSlot = (this.selectedSlot + 1) % this.slotCount;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      this.onSelect?.(this.selectedSlot);
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, width, height);

    const panelW = 440;
    const panelH = 320;
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    ctx.fillStyle = '#1a1510';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // 标题
    ctx.font = 'bold 22px serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText(this.mode === 'save' ? '保存游戏' : '加载存档', width / 2, panelY + 35);

    // 存档槽位
    for (let i = 0; i < this.slotCount; i++) {
      const y = panelY + 60 + i * 75;
      const isSelected = i === this.selectedSlot;
      const summary = this.saveSystem.getSaveSummary(i);

      // 选中高亮
      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.12)';
        ctx.fillRect(panelX + 20, y - 5, panelW - 40, 65);
      }

      // 槽位边框
      ctx.strokeStyle = isSelected ? '#cc8822' : '#444';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.strokeRect(panelX + 20, y - 5, panelW - 40, 65);

      // 槽位标题
      ctx.font = isSelected ? 'bold 16px sans-serif' : '15px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(`存档 ${i + 1}`, panelX + 35, y + 15);

      if (summary) {
        // 存档信息
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(`等级: ${summary.level}  灵魂: ${summary.souls}`, panelX + 35, y + 38);

        if (summary.timestamp) {
          const date = new Date(summary.timestamp);
          ctx.fillStyle = '#666';
          ctx.fillText(date.toLocaleString(), panelX + 35, y + 55);
        }
      } else {
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#555';
        ctx.fillText('— 空 —', panelX + 35, y + 35);
      }
    }

    // 提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择  Enter 确认  Esc 取消', width / 2, panelY + panelH - 15);
    ctx.textAlign = 'left';
  }
}
