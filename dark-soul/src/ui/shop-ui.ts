import type { Player } from '../entities/player';
import type { InputManager } from '../core/input';
import { getItemData } from '../systems/inventory';
import { getWeaponData, getArmorData } from '../systems/equipment';
import { getRingData } from '../systems/rings';

// ── 商店物品条目 ──

interface ShopItem {
  itemId: string;
  type: 'item' | 'weapon' | 'armor' | 'ring';
  price: number;
}

/** 默认商人库存 */
const MERCHANT_STOCK: ShopItem[] = [
  { itemId: 'green-blossom', type: 'item', price: 200 },
  { itemId: 'antidote', type: 'item', price: 150 },
  { itemId: 'humanity', type: 'item', price: 500 },
  { itemId: 'divine-blessing', type: 'item', price: 2000 },
  { itemId: 'titanite-shard', type: 'item', price: 300 },
  { itemId: 'rusted-sword', type: 'weapon', price: 300 },
  { itemId: 'dagger', type: 'weapon', price: 500 },
  { itemId: 'sorcerer-staff', type: 'weapon', price: 800 },
  { itemId: 'long-sword', type: 'weapon', price: 1000 },
  { itemId: 'spear', type: 'weapon', price: 1200 },
  { itemId: 'leather-chest', type: 'armor', price: 1000 },
  { itemId: 'leather-boots', type: 'armor', price: 500 },
  { itemId: 'life-ring', type: 'ring', price: 2000 },
  { itemId: 'chloranthy-ring', type: 'ring', price: 1500 },
];

/** 商店界面 — 商品列表/详情/购买，灵魂货币系统 */
export class ShopUI {
  isActive: boolean = false;
  private shopItems: ShopItem[] = [];
  private selectedIndex: number = 0;
  private scrollOffset: number = 0;
  private readonly maxVisible = 14;

  onItemPurchased: ((itemId: string, price: number) => void) | null = null;

  open(player: Player, shopId: string = 'merchant'): void {
    this.isActive = true;
    this.selectedIndex = 0;
    this.scrollOffset = 0;
    // 加载库存
    this.shopItems = shopId === 'merchant' ? [...MERCHANT_STOCK] : [];
  }

  close(): void {
    this.isActive = false;
  }

  update(input: InputManager, player: Player): void {
    if (!this.isActive) return;

    if (input.isKeyPressed('Escape')) {
      this.close();
      return;
    }
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      this.updateScroll();
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedIndex = Math.min(this.shopItems.length - 1, this.selectedIndex + 1);
      this.updateScroll();
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      this.buySelected(player);
    }
  }

  private updateScroll(): void {
    if (this.selectedIndex >= this.scrollOffset + this.maxVisible) {
      this.scrollOffset = this.selectedIndex - this.maxVisible + 1;
    }
    if (this.selectedIndex < this.scrollOffset) {
      this.scrollOffset = this.selectedIndex;
    }
  }

  private buySelected(player: Player): void {
    if (this.selectedIndex >= this.shopItems.length) return;
    const item = this.shopItems[this.selectedIndex];
    if (player.stats.heldSouls < item.price) return;
    this.onItemPurchased?.(item.itemId, item.price);
  }

  private getItemName(item: ShopItem): string {
    if (item.type === 'weapon') {
      return getWeaponData(item.itemId)?.name ?? item.itemId;
    }
    if (item.type === 'armor') {
      return getArmorData(item.itemId)?.name ?? item.itemId;
    }
    if (item.type === 'ring') {
      return getRingData(item.itemId)?.name ?? item.itemId;
    }
    return getItemData(item.itemId)?.name ?? item.itemId;
  }

  private getItemDescription(item: ShopItem): string {
    if (item.type === 'weapon') {
      return getWeaponData(item.itemId)?.description ?? '';
    }
    if (item.type === 'armor') {
      return getArmorData(item.itemId)?.description ?? '';
    }
    if (item.type === 'ring') {
      return getRingData(item.itemId)?.description ?? '';
    }
    return getItemData(item.itemId)?.description ?? '';
  }

  // ── 渲染 ──

  render(ctx: CanvasRenderingContext2D, width: number, height: number, player: Player): void {
    if (!this.isActive) return;

    const panelX = 40;
    const panelY = 40;
    const panelW = width - 80;
    const panelH = height - 80;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, width, height);

    // 面板
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // 标题 + 灵魂数
    ctx.font = 'bold 20px serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText('商店', width / 2, panelY + 30);

    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#ffcc44';
    ctx.textAlign = 'right';
    ctx.fillText(`灵魂: ${player.stats.heldSouls}`, panelX + panelW - 20, panelY + 30);

    // 分割线
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(panelX + 10, panelY + 44);
    ctx.lineTo(panelX + panelW - 10, panelY + 44);
    ctx.stroke();

    // 左侧商品列表
    const listX = panelX + 20;
    const listY = panelY + 60;
    const listW = panelW * 0.55;
    const itemHeight = 28;

    if (this.shopItems.length === 0) {
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#555';
      ctx.textAlign = 'center';
      ctx.fillText('（无商品）', listX + listW / 2, listY + 40);
    }

    for (let i = this.scrollOffset; i < this.shopItems.length && i < this.scrollOffset + this.maxVisible; i++) {
      const y = listY + (i - this.scrollOffset) * itemHeight;
      const isSelected = i === this.selectedIndex;
      const item = this.shopItems[i];
      const canAfford = player.stats.heldSouls >= item.price;

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.15)';
        ctx.fillRect(listX, y - 2, listW, itemHeight);
      }

      // 类型色条
      const typeColor = this.getTypeColor(item.type);
      ctx.fillStyle = typeColor;
      ctx.fillRect(listX + 6, y + 6, 4, 16);

      // 名称
      ctx.font = '14px sans-serif';
      ctx.fillStyle = isSelected ? (canAfford ? '#ffcc44' : '#cc4444') : (canAfford ? '#aaa' : '#664444');
      ctx.textAlign = 'left';
      ctx.fillText(this.getItemName(item), listX + 16, y + 16);

      // 价格
      ctx.font = '12px sans-serif';
      ctx.fillStyle = canAfford ? '#ffcc44' : '#cc4444';
      ctx.textAlign = 'right';
      ctx.fillText(`${item.price} 灵魂`, listX + listW - 8, y + 16);
    }

    ctx.textAlign = 'left';

    // 右侧详情
    const detailX = panelX + panelW * 0.6;
    const detailY = listY;
    const detailW = panelW * 0.35;

    if (this.shopItems.length > 0 && this.selectedIndex < this.shopItems.length) {
      const item = this.shopItems[this.selectedIndex];
      const canAfford = player.stats.heldSouls >= item.price;

      // 名称
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#ffcc44';
      ctx.fillText(this.getItemName(item), detailX, detailY + 20);

      // 类型
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#888';
      const typeLabels: Record<string, string> = { item: '物品', weapon: '武器', armor: '防具', ring: '戒指' };
      ctx.fillText(`类型: ${typeLabels[item.type]}`, detailX, detailY + 45);

      // 描述
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#aaa';
      this.wrapText(ctx, this.getItemDescription(item), detailX, detailY + 68, detailW, 18);

      let infoY = detailY + 110;

      // 武器属性
      if (item.type === 'weapon') {
        const data = getWeaponData(item.itemId);
        if (data) {
          ctx.fillStyle = '#cc8844';
          ctx.fillText(`伤害: ${data.damage}`, detailX, infoY);
          infoY += 18;
          ctx.fillStyle = '#888';
          ctx.fillText(`重量: ${data.weight}`, detailX, infoY);
          infoY += 18;
          const scalings: string[] = [];
          if (data.scaling.str > 0) scalings.push(`力${data.scaling.str.toFixed(1)}`);
          if (data.scaling.dex > 0) scalings.push(`敏${data.scaling.dex.toFixed(1)}`);
          if (data.scaling.int > 0) scalings.push(`智${data.scaling.int.toFixed(1)}`);
          if (data.scaling.fth > 0) scalings.push(`信${data.scaling.fth.toFixed(1)}`);
          if (scalings.length > 0) {
            ctx.fillText(`加成: ${scalings.join(' / ')}`, detailX, infoY);
            infoY += 18;
          }
        }
      }

      // 防具属性
      if (item.type === 'armor') {
        const data = getArmorData(item.itemId);
        if (data) {
          ctx.fillStyle = '#4488cc';
          ctx.fillText(`防御: ${data.defense}`, detailX, infoY);
          infoY += 18;
          ctx.fillStyle = '#888';
          ctx.fillText(`重量: ${data.weight}`, detailX, infoY);
          infoY += 18;
        }
      }

      // 戒指属性
      if (item.type === 'ring') {
        const data = getRingData(item.itemId);
        if (data) {
          ctx.fillStyle = '#cc88ff';
          ctx.fillText('── 戒指加成 ──', detailX, infoY);
          infoY += 18;
          const bonusLabels: Record<string, string> = {
            maxHP: '最大HP', maxStamina: '最大体力', maxEquipLoad: '最大装备重量',
            strength: '力量', dexterity: '敏捷', intelligence: '智力', faith: '信仰',
            defense: '防御力', staminaRecovery: '体力恢复', soulBonus: '灵魂获取',
          };
          for (const [key, value] of Object.entries(data.bonus)) {
            const label = bonusLabels[key] ?? key;
            const displayVal = key === 'soulBonus' ? `+${((value as number) * 100).toFixed(0)}%` : `+${value}`;
            ctx.fillText(`${label}: ${displayVal}`, detailX, infoY);
            infoY += 16;
          }
        }
      }

      // 物品效果
      if (item.type === 'item') {
        const data = getItemData(item.itemId);
        if (data?.effect) {
          ctx.fillStyle = '#66aa66';
          const effectLabels: Record<string, string> = {
            heal: `恢复 ${data.effect.value} 生命值`,
            'restore-stamina': `恢复 ${data.effect.value} 体力`,
            'gain-souls': `获得 ${data.effect.value} 灵魂`,
            'gain-humanity': `获得 ${data.effect.value} 人性`,
            'cure-poison': '解除中毒',
          };
          ctx.fillText(effectLabels[data.effect.type] ?? `${data.effect.type}: ${data.effect.value}`, detailX, infoY);
          infoY += 20;
        }
      }

      // 价格 + 购买提示
      infoY += 10;
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = canAfford ? '#ffcc44' : '#cc4444';
      ctx.fillText(`价格: ${item.price} 灵魂`, detailX, infoY);
      infoY += 22;

      ctx.font = '13px sans-serif';
      if (canAfford) {
        ctx.fillStyle = '#44cc44';
        ctx.fillText('Enter 购买', detailX, infoY);
      } else {
        ctx.fillStyle = '#cc4444';
        ctx.fillText('灵魂不足', detailX, infoY);
      }
    }

    // 操作提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择  Enter 购买  Esc 关闭', width / 2, panelY + panelH - 15);
    ctx.textAlign = 'left';
  }

  // ── 辅助 ──

  private getTypeColor(type: string): string {
    switch (type) {
      case 'weapon': return '#4488cc';
      case 'armor': return '#4488cc';
      case 'ring': return '#cc88ff';
      case 'item': return '#44cc44';
      default: return '#888';
    }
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
