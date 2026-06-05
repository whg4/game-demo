import type { Player } from '../entities/player';
import type { InputManager } from '../core/input';
import { getItemData } from '../systems/inventory';
import { getWeaponData } from '../systems/equipment';

export class InventoryUI {
  isActive: boolean = false;
  private selectedCategory: number = 0;
  private categories = ['全部', '武器', '防具', '消耗品', '材料', '关键物品'];
  private selectedIndex: number = 0;
  private scrollOffset: number = 0;

  private selectedAction: number = 0;
  private actions = ['使用', '丢弃'];

  private viewMode: 'list' | 'detail' = 'list';

  open(): void {
    this.isActive = true;
    this.selectedIndex = 0;
    this.scrollOffset = 0;
    this.viewMode = 'list';
  }

  close(): void {
    this.isActive = false;
  }

  update(input: InputManager): void {
    if (!this.isActive) return;

    if (this.viewMode === 'list') {
      if (input.isKeyPressed('Escape') || input.isKeyPressed('KeyI')) {
        this.close();
        return;
      }
      if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')) {
        this.selectedCategory = (this.selectedCategory - 1 + this.categories.length) % this.categories.length;
        this.selectedIndex = 0;
      }
      if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
        this.selectedCategory = (this.selectedCategory + 1) % this.categories.length;
        this.selectedIndex = 0;
      }
      if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
        this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      }
      if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
        this.selectedIndex++;
      }
      if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
        this.viewMode = 'detail';
        this.selectedAction = 0;
      }
    } else if (this.viewMode === 'detail') {
      if (input.isKeyPressed('Escape')) {
        this.viewMode = 'list';
        return;
      }
      if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
        this.selectedAction = (this.selectedAction - 1 + this.actions.length) % this.actions.length;
      }
      if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
        this.selectedAction = (this.selectedAction + 1) % this.actions.length;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number, player: Player): void {
    if (!this.isActive) return;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, width, height);

    const panelX = 40;
    const panelY = 40;
    const panelW = width - 80;
    const panelH = height - 80;

    // 面板背景
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // 标题
    ctx.font = 'bold 20px serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText('背包', width / 2, panelY + 30);

    // 分类标签
    const tabY = panelY + 50;
    for (let i = 0; i < this.categories.length; i++) {
      const tabX = panelX + 20 + i * 90;
      const isSelected = i === this.selectedCategory;
      ctx.font = isSelected ? 'bold 14px sans-serif' : '13px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#666';
      ctx.textAlign = 'center';
      ctx.fillText(this.categories[i], tabX + 40, tabY);

      if (isSelected) {
        ctx.strokeStyle = '#cc8822';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tabX, tabY + 8);
        ctx.lineTo(tabX + 80, tabY + 8);
        ctx.stroke();
      }
    }

    // 分割线
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(panelX + 10, tabY + 16);
    ctx.lineTo(panelX + panelW - 10, tabY + 16);
    ctx.stroke();

    // 左侧物品列表
    const listX = panelX + 20;
    const listY = tabY + 30;
    const listW = panelW * 0.55;
    const itemHeight = 28;

    const filteredItems = this.getFilteredItems(player);

    for (let i = this.scrollOffset; i < filteredItems.length && i < this.scrollOffset + 14; i++) {
      const y = listY + (i - this.scrollOffset) * itemHeight;
      const isSelected = i === this.selectedIndex;
      const invItem = filteredItems[i];
      const data = getItemData(invItem.itemId);

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.15)';
        ctx.fillRect(listX, y - 2, listW, itemHeight);
      }

      // 物品名称
      ctx.font = '14px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(data?.name ?? invItem.itemId, listX + 10, y + 16);

      // 数量
      if (invItem.quantity > 1) {
        ctx.fillStyle = '#888';
        ctx.fillText(`×${invItem.quantity}`, listX + listW - 40, y + 16);
      }
    }

    // 右侧详情
    const detailX = panelX + panelW * 0.6;
    const detailY = listY;
    const detailW = panelW * 0.35;

    if (filteredItems.length > 0 && this.selectedIndex < filteredItems.length) {
      const invItem = filteredItems[this.selectedIndex];
      const data = getItemData(invItem.itemId);

      if (data) {
        // 物品名称
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ffcc44';
        ctx.textAlign = 'left';
        ctx.fillText(data.name, detailX, detailY + 20);

        // 类型
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#888';
        ctx.fillText(`类型: ${data.type}`, detailX, detailY + 45);

        // 描述
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#aaa';
        this.wrapText(ctx, data.description, detailX, detailY + 70, detailW, 18);

        // 效果
        if (data.effect) {
          ctx.fillStyle = '#66aa66';
          ctx.fillText(`效果: ${data.effect.type} +${data.effect.value}`, detailX, detailY + 130);
        }

        // 操作按钮
        if (this.viewMode === 'detail') {
          const actionY = detailY + 180;
          for (let a = 0; a < this.actions.length; a++) {
            const ay = actionY + a * 30;
            const isActionSelected = a === this.selectedAction;
            ctx.font = isActionSelected ? 'bold 14px sans-serif' : '14px sans-serif';
            ctx.fillStyle = isActionSelected ? '#ffcc44' : '#888';
            ctx.fillText(this.actions[a], detailX + 20, ay);
          }
        }
      }
    }

    // 操作提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('←→ 切换分类  ↑↓ 选择  Enter 操作  I/Esc 关闭', width / 2, panelY + panelH - 15);

    ctx.textAlign = 'left';
  }

  private getFilteredItems(player: Player): Array<{ itemId: string; quantity: number }> {
    if (this.selectedCategory === 0) return player.inventory;

    const typeMap: Record<number, string> = {
      1: 'weapon', 2: 'armor', 3: 'consumable', 4: 'material', 5: 'key',
    };
    const targetType = typeMap[this.selectedCategory];

    return player.inventory.filter((inv) => {
      const data = getItemData(inv.itemId);
      if (!data) return false;
      if (targetType === 'weapon') return data.type === 'consumable' && false; // 武器不在物品系统
      if (targetType === 'armor') return false;
      return data.type === targetType;
    });
  }

  private wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
    const chars = text.split('');
    let line = '';
    let currentY = y;
    for (const char of chars) {
      const testLine = line + char;
      if (ctx.measureText(testLine).width > maxWidth) {
        ctx.fillText(line, x, currentY);
        line = char;
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  }
}
