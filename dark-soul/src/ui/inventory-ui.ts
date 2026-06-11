import type { Player } from '../entities/player';
import type { InputManager } from '../core/input';
import type { InventoryItem, EquipmentSlots } from '../types';
import { getItemData } from '../systems/inventory';
import { getWeaponData, getArmorData, EquipmentSystem } from '../systems/equipment';
import { getRingData, RingSystem } from '../systems/rings';

// ── 统一显示项类型 ──

interface DisplayItem {
  id: string;
  name: string;
  type: string;
  description: string;
  source: 'inventory' | 'equipment';
  quantity: number;
  equipmentSlot?: keyof EquipmentSlots;
  effect?: { type: string; value: number };
  defense?: number;
  weight?: number;
  damage?: number;
  scaling?: { str: number; dex: number; int: number; fth: number };
}

/** 背包/装备界面 — 7 分类 Tab、装备对比面板、装备/使用/丢弃操作 */
export class InventoryUI {
  isActive: boolean = false;
  private selectedCategory: number = 0;
  private categories = ['全部', '武器', '防具', '戒指', '消耗品', '材料', '关键物品'];
  private selectedIndex: number = 0;
  private scrollOffset: number = 0;

  private selectedAction: number = 0;
  private actions: string[] = [];

  private viewMode: 'list' | 'detail' = 'list';
  private cachedDisplayItems: DisplayItem[] = [];

  // 回调
  onItemUsed: ((itemId: string) => void) | null = null;
  onItemDiscarded: ((itemId: string) => void) | null = null;
  onWeaponEquipped: ((weaponId: string, slot: 'weapon1' | 'weapon2') => void) | null = null;
  onArmorEquipped: ((armorId: string) => void) | null = null;
  onUnequipped: ((slot: keyof EquipmentSlots) => void) | null = null;
  onRingEquipped: ((ringId: string, slot: 'ring1' | 'ring2') => void) | null = null;

  open(): void {
    this.isActive = true;
    this.selectedIndex = 0;
    this.scrollOffset = 0;
    this.viewMode = 'list';
  }

  close(): void {
    this.isActive = false;
  }

  update(input: InputManager, player: Player): void {
    if (!this.isActive) return;

    if (this.viewMode === 'list') {
      if (input.isKeyPressed('Escape') || input.isKeyPressed('KeyI')) {
        this.close();
        return;
      }
      if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA')) {
        this.selectedCategory = (this.selectedCategory - 1 + this.categories.length) % this.categories.length;
        this.selectedIndex = 0;
        this.scrollOffset = 0;
      }
      if (input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
        this.selectedCategory = (this.selectedCategory + 1) % this.categories.length;
        this.selectedIndex = 0;
        this.scrollOffset = 0;
      }
      if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
        this.selectedIndex = Math.max(0, this.selectedIndex - 1);
        this.updateScroll();
      }
      if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
        this.selectedIndex++;
        this.updateScroll();
      }
      if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
        const items = this.getDisplayItems(player);
        if (items.length > 0 && this.selectedIndex < items.length) {
          this.viewMode = 'detail';
          this.selectedAction = 0;
          this.actions = this.getActionsForItem(items[this.selectedIndex]);
        }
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
      if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
        this.executeAction(player);
      }
    }
  }

  private updateScroll(): void {
    const maxVisible = 14;
    if (this.selectedIndex >= this.scrollOffset + maxVisible) {
      this.scrollOffset = this.selectedIndex - maxVisible + 1;
    }
    if (this.selectedIndex < this.scrollOffset) {
      this.scrollOffset = this.selectedIndex;
    }
  }

  // ── 动作逻辑 ──

  private getActionsForItem(item: DisplayItem): string[] {
    if (item.source === 'equipment') {
      return ['卸下'];
    }
    // 未装备的武器/防具/戒指可以装备
    if (item.type === 'weapon' || item.type === 'armor' || item.type === 'ring') {
      return ['装备', '丢弃'];
    }
    // 消耗品和灵魂可以使用
    if (item.type === 'consumable' || item.type === 'soul' || item.type === 'humanity') {
      return ['使用', '丢弃'];
    }
    return ['丢弃'];
  }

  private executeAction(player: Player): void {
    const items = this.cachedDisplayItems;
    if (this.selectedIndex >= items.length) return;
    const item = items[this.selectedIndex];
    const action = this.actions[this.selectedAction];

    if (action === '使用') {
      // 通过 InventorySystem 的索引找到正确的物品
      const invIdx = player.inventory.findIndex(i => i.itemId === item.id);
      if (invIdx !== -1) {
        this.onItemUsed?.(item.id);
      }
    } else if (action === '丢弃') {
      this.onItemDiscarded?.(item.id);
    } else if (action === '卸下' && item.equipmentSlot) {
      this.onUnequipped?.(item.equipmentSlot);
    } else if (action === '装备') {
      this.equipItem(player, item);
    }

    this.viewMode = 'list';
  }

  private equipItem(player: Player, item: DisplayItem): void {
    if (item.type === 'weapon') {
      const slot = !player.equipment.weapon1 ? 'weapon1' : !player.equipment.weapon2 ? 'weapon2' : 'weapon1';
      this.onWeaponEquipped?.(item.id, slot);
    } else if (item.type === 'armor') {
      this.onArmorEquipped?.(item.id);
    } else if (item.type === 'ring') {
      const slot = !player.equipment.ring1 ? 'ring1' : !player.equipment.ring2 ? 'ring2' : 'ring1';
      this.onRingEquipped?.(item.id, slot);
    }
    // 从背包中移除已装备的物品
    if (item.source === 'inventory') {
      const invIdx = player.inventory.findIndex(i => i.itemId === item.id);
      if (invIdx !== -1) {
        const inv = player.inventory[invIdx];
        if (inv.quantity > 1) {
          inv.quantity--;
        } else {
          player.inventory.splice(invIdx, 1);
        }
      }
    }
  }

  // ── 构建统一显示列表 ──

  private getDisplayItems(player: Player): DisplayItem[] {
    this.cachedDisplayItems = this.buildDisplayItems(player);
    return this.cachedDisplayItems;
  }

  private buildDisplayItems(player: Player): DisplayItem[] {
    const cat = this.selectedCategory;

    // 武器分类：已装备 + 背包中可装备的
    if (cat === 1) {
      return [...this.getEquippedWeapons(player), ...this.getInventoryWeapons(player)];
    }
    // 防具分类：已装备 + 背包中可装备的
    if (cat === 2) {
      return [...this.getEquippedArmor(player), ...this.getInventoryArmor(player)];
    }
    // 戒指分类：已装备 + 背包中可装备的
    if (cat === 3) {
      return [...this.getEquippedRings(player), ...this.getInventoryRings(player)];
    }

    // 消耗品/材料/关键物品：从 player.inventory 过滤
    const typeMap: Record<number, string> = { 4: 'consumable', 5: 'material', 6: 'key' };
    if (cat >= 4 && cat <= 6) {
      const targetType = typeMap[cat];
      return player.inventory
        .filter(inv => {
          const data = getItemData(inv.itemId);
          return data && data.type === targetType;
        })
        .map(inv => {
          const data = getItemData(inv.itemId)!;
          return {
            id: inv.itemId,
            name: data.name,
            type: data.type,
            description: data.description,
            source: 'inventory' as const,
            quantity: inv.quantity,
            effect: data.effect,
          };
        });
    }

    // 全部：背包物品 + 装备的武器/防具/戒指
    const result: DisplayItem[] = [];

    // 装备的武器
    result.push(...this.getEquippedWeapons(player));
    // 装备的防具
    result.push(...this.getEquippedArmor(player));
    // 装备的戒指
    result.push(...this.getEquippedRings(player));
    // 背包物品
    for (const inv of player.inventory) {
      const data = getItemData(inv.itemId);
      if (!data) continue;
      result.push({
        id: inv.itemId,
        name: data.name,
        type: data.type,
        description: data.description,
        source: 'inventory',
        quantity: inv.quantity,
        effect: data.effect,
      });
    }

    return result;
  }

  private getEquippedWeapons(player: Player): DisplayItem[] {
    const result: DisplayItem[] = [];
    for (const slot of ['weapon1', 'weapon2'] as const) {
      const weaponId = player.equipment[slot];
      if (!weaponId) continue;
      const data = getWeaponData(weaponId);
      if (!data) continue;
      const level = EquipmentSystem.getWeaponReinforceLevel(player, weaponId);
      const reinforcedDamage = EquipmentSystem.getWeaponDamageWithReinforce(player, weaponId);
      result.push({
        id: weaponId,
        name: level > 0 ? `${data.name} +${level}` : data.name,
        type: 'weapon',
        description: data.description,
        source: 'equipment',
        quantity: 1,
        equipmentSlot: slot,
        damage: reinforcedDamage,
        weight: data.weight,
        scaling: data.scaling,
      });
    }
    return result;
  }

  private getEquippedArmor(player: Player): DisplayItem[] {
    const result: DisplayItem[] = [];
    for (const slot of ['helmet', 'chest', 'gloves', 'boots'] as const) {
      const armorId = player.equipment[slot];
      if (!armorId) continue;
      const data = getArmorData(armorId);
      if (!data) continue;
      const slotName = { helmet: '头', chest: '胸', gloves: '手', boots: '足' }[slot];
      result.push({
        id: armorId,
        name: data.name,
        type: 'armor',
        description: data.description,
        source: 'equipment',
        quantity: 1,
        equipmentSlot: slot,
        defense: data.defense,
        weight: data.weight,
      });
    }
    return result;
  }

  private getEquippedRings(player: Player): DisplayItem[] {
    const result: DisplayItem[] = [];
    for (const slot of ['ring1', 'ring2'] as const) {
      const ringId = player.equipment[slot];
      if (!ringId) continue;
      const data = getRingData(ringId);
      if (!data) continue;
      result.push({
        id: ringId,
        name: data.name,
        type: 'ring',
        description: data.description,
        source: 'equipment',
        quantity: 1,
        equipmentSlot: slot,
      });
    }
    return result;
  }

  private getInventoryWeapons(player: Player): DisplayItem[] {
    const equippedIds = new Set([player.equipment.weapon1, player.equipment.weapon2].filter(Boolean));
    return player.inventory
      .filter(inv => {
        if (equippedIds.has(inv.itemId)) return false;
        const data = getWeaponData(inv.itemId);
        return !!data;
      })
      .map(inv => {
        const data = getWeaponData(inv.itemId)!;
        const level = EquipmentSystem.getWeaponReinforceLevel(player, inv.itemId);
        return {
          id: inv.itemId,
          name: level > 0 ? `${data.name} +${level}` : data.name,
          type: 'weapon',
          description: data.description,
          source: 'inventory' as const,
          quantity: inv.quantity,
          damage: EquipmentSystem.getWeaponDamageWithReinforce(player, inv.itemId),
          weight: data.weight,
          scaling: data.scaling,
        };
      });
  }

  private getInventoryArmor(player: Player): DisplayItem[] {
    const equippedIds = new Set(
      ['helmet', 'chest', 'gloves', 'boots'].map(s => player.equipment[s as keyof EquipmentSlots]).filter(Boolean)
    );
    return player.inventory
      .filter(inv => {
        if (equippedIds.has(inv.itemId)) return false;
        const data = getArmorData(inv.itemId);
        return !!data;
      })
      .map(inv => {
        const data = getArmorData(inv.itemId)!;
        return {
          id: inv.itemId,
          name: data.name,
          type: 'armor',
          description: data.description,
          source: 'inventory' as const,
          quantity: inv.quantity,
          defense: data.defense,
          weight: data.weight,
        };
      });
  }

  private getInventoryRings(player: Player): DisplayItem[] {
    const equippedIds = new Set([player.equipment.ring1, player.equipment.ring2].filter(Boolean));
    return player.inventory
      .filter(inv => {
        if (equippedIds.has(inv.itemId)) return false;
        const data = getRingData(inv.itemId);
        return !!data;
      })
      .map(inv => {
        const data = getRingData(inv.itemId)!;
        return {
          id: inv.itemId,
          name: data.name,
          type: 'ring',
          description: data.description,
          source: 'inventory' as const,
          quantity: inv.quantity,
        };
      });
  }

  // ── 渲染 ──

  render(ctx: CanvasRenderingContext2D, width: number, height: number, player: Player): void {
    if (!this.isActive) return;

    const displayItems = this.getDisplayItems(player);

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
    ctx.fillText('背包 / 装备', width / 2, panelY + 30);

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
    const maxVisible = 14;

    // 钳制索引
    if (displayItems.length > 0) {
      this.selectedIndex = Math.min(this.selectedIndex, displayItems.length - 1);
    }

    if (displayItems.length === 0) {
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#555';
      ctx.textAlign = 'center';
      ctx.fillText('（无物品）', listX + listW / 2, listY + 40);
    }

    for (let i = this.scrollOffset; i < displayItems.length && i < this.scrollOffset + maxVisible; i++) {
      const y = listY + (i - this.scrollOffset) * itemHeight;
      const isSelected = i === this.selectedIndex;
      const item = displayItems[i];

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.15)';
        ctx.fillRect(listX, y - 2, listW, itemHeight);
      }

      // 图标颜色标记
      const typeColor = this.getTypeColor(item.type, item.source);
      ctx.fillStyle = typeColor;
      ctx.fillRect(listX + 6, y + 6, 4, 16);

      // 物品名称
      ctx.font = '14px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, listX + 16, y + 16);

      // 数量 / 装备标记
      if (item.source === 'equipment') {
        ctx.fillStyle = '#66aa66';
        ctx.font = '11px sans-serif';
        ctx.fillText('装备中', listX + listW - 44, y + 16);
      } else if (item.quantity > 1) {
        ctx.fillStyle = '#888';
        ctx.font = '13px sans-serif';
        ctx.fillText(`×${item.quantity}`, listX + listW - 36, y + 16);
      }
    }

    // 右侧详情
    const detailX = panelX + panelW * 0.6;
    const detailY = listY;
    const detailW = panelW * 0.35;

    if (displayItems.length > 0 && this.selectedIndex < displayItems.length) {
      const item = displayItems[this.selectedIndex];

      // 物品名称
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#ffcc44';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, detailX, detailY + 20);

      // 类型
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#888';
      const typeLabel = this.getTypeLabel(item.type, item.source);
      ctx.fillText(`类型: ${typeLabel}`, detailX, detailY + 45);

      // 描述
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#aaa';
      this.wrapText(ctx, item.description, detailX, detailY + 68, detailW, 18);

      let infoY = detailY + 110;

      // 效果（消耗品）
      if (item.effect) {
        ctx.fillStyle = '#66aa66';
        const effectLabel = this.getEffectLabel(item.effect.type, item.effect.value);
        ctx.fillText(effectLabel, detailX, infoY);
        infoY += 20;
      }

      // 武器属性
      if (item.damage !== undefined) {
        ctx.fillStyle = '#cc8844';
        ctx.fillText(`伤害: ${item.damage}`, detailX, infoY);
        infoY += 18;
        if (item.weight !== undefined) {
          ctx.fillStyle = '#888';
          ctx.fillText(`重量: ${item.weight}`, detailX, infoY);
          infoY += 18;
        }
        if (item.scaling) {
          ctx.fillStyle = '#888';
          const scalings: string[] = [];
          if (item.scaling.str > 0) scalings.push(`力${item.scaling.str.toFixed(1)}`);
          if (item.scaling.dex > 0) scalings.push(`敏${item.scaling.dex.toFixed(1)}`);
          if (item.scaling.int > 0) scalings.push(`智${item.scaling.int.toFixed(1)}`);
          if (item.scaling.fth > 0) scalings.push(`信${item.scaling.fth.toFixed(1)}`);
          if (scalings.length > 0) {
            ctx.fillText(`加成: ${scalings.join(' / ')}`, detailX, infoY);
            infoY += 18;
          }
        }
      }

      // 防具属性
      if (item.defense !== undefined) {
        ctx.fillStyle = '#4488cc';
        ctx.fillText(`防御: ${item.defense}`, detailX, infoY);
        infoY += 18;
        if (item.weight !== undefined) {
          ctx.fillStyle = '#888';
          ctx.fillText(`重量: ${item.weight}`, detailX, infoY);
          infoY += 18;
        }
      }

      // 戒指属性
      if (item.type === 'ring') {
        const ringData = getRingData(item.id);
        if (ringData) {
          ctx.fillStyle = '#cc88ff';
          ctx.fillText('── 戒指加成 ──', detailX, infoY);
          infoY += 18;
          const bonusLabels: Record<string, string> = {
            maxHP: '最大HP',
            maxStamina: '最大体力',
            maxEquipLoad: '最大装备重量',
            strength: '力量',
            dexterity: '敏捷',
            intelligence: '智力',
            faith: '信仰',
            defense: '防御力',
            staminaRecovery: '体力恢复',
            soulBonus: '灵魂获取',
          };
          for (const [key, value] of Object.entries(ringData.bonus)) {
            const label = bonusLabels[key] ?? key;
            const displayVal = key === 'soulBonus' ? `+${((value as number) * 100).toFixed(0)}%` : `+${value}`;
            ctx.fillText(`${label}: ${displayVal}`, detailX, infoY);
            infoY += 16;
          }
        }
      }

      // 装备对比面板（未装备的武器/防具/戒指 vs 当前已装备的）
      if (item.source === 'inventory') {
        infoY = this.renderComparisonPanel(ctx, player, item, detailX, infoY, detailW);
      }

      // 装备重量信息
      if (item.source === 'equipment') {
        infoY += 6;
        ctx.fillStyle = '#666';
        ctx.font = '11px sans-serif';
        const eqWeight = EquipmentSystem.getEquippedWeight(player);
        const maxLoad = player.stats.maxEquipLoad;
        const ratio = EquipmentSystem.getWeightRatio(player);
        const rollType = EquipmentSystem.getRollType(ratio);
        const rollLabel = { fast: '快翻滚', medium: '中翻滚', slow: '慢翻滚', none: '无法翻滚' }[rollType];
        ctx.fillText(`装备重量: ${eqWeight.toFixed(1)} / ${maxLoad} (${rollLabel})`, detailX, infoY);
        infoY += 16;

        // 武器对比面板（双武器槽对比）
        if (item.type === 'weapon' && player.equipment.weapon1 && player.equipment.weapon2) {
          const w1 = getWeaponData(player.equipment.weapon1);
          const w2 = getWeaponData(player.equipment.weapon2);
          if (w1 && w2) {
            const d1 = EquipmentSystem.getWeaponDamageWithReinforce(player, player.equipment.weapon1);
            const d2 = EquipmentSystem.getWeaponDamageWithReinforce(player, player.equipment.weapon2);
            const l1 = EquipmentSystem.getWeaponReinforceLevel(player, player.equipment.weapon1);
            const l2 = EquipmentSystem.getWeaponReinforceLevel(player, player.equipment.weapon2);

            ctx.fillStyle = '#aaa';
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText('── 武器对比 ──', detailX, infoY);
            infoY += 18;

            ctx.font = '11px sans-serif';
            // 名称
            ctx.fillStyle = '#cc8844';
            ctx.fillText(`${w1.name}${l1 > 0 ? ' +' + l1 : ''}`, detailX, infoY);
            ctx.fillStyle = '#888';
            ctx.fillText('vs', detailX + detailW * 0.42, infoY);
            ctx.fillStyle = '#4488cc';
            ctx.fillText(`${w2.name}${l2 > 0 ? ' +' + l2 : ''}`, detailX + detailW * 0.5, infoY);
            infoY += 16;

            // 伤害对比
            const diff = d2 - d1;
            ctx.fillStyle = '#aaa';
            ctx.fillText(`伤害: ${d1}`, detailX, infoY);
            ctx.fillStyle = diff > 0 ? '#44cc44' : diff < 0 ? '#cc4444' : '#888';
            ctx.fillText(`vs ${d2} (${diff >= 0 ? '+' : ''}${diff})`, detailX + detailW * 0.5, infoY);
            infoY += 14;

            // 重量对比
            const wDiff = w2.weight - w1.weight;
            ctx.fillStyle = '#aaa';
            ctx.fillText(`重量: ${w1.weight}`, detailX, infoY);
            ctx.fillStyle = wDiff < 0 ? '#44cc44' : wDiff > 0 ? '#cc4444' : '#888';
            ctx.fillText(`vs ${w2.weight} (${wDiff >= 0 ? '+' : ''}${wDiff.toFixed(1)})`, detailX + detailW * 0.5, infoY);
          }
        }
      }

      // 操作按钮
      if (this.viewMode === 'detail' && this.actions.length > 0) {
        const actionY = detailY + 200;
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#555';
        ctx.fillText('── 操作 ──', detailX, actionY - 6);

        for (let a = 0; a < this.actions.length; a++) {
          const ay = actionY + 10 + a * 28;
          const isActionSelected = a === this.selectedAction;
          ctx.font = isActionSelected ? 'bold 14px sans-serif' : '14px sans-serif';
          ctx.fillStyle = isActionSelected ? '#ffcc44' : '#888';

          // 选中指示器
          if (isActionSelected) {
            ctx.fillStyle = '#ffcc44';
            ctx.fillText('▸', detailX + 6, ay);
          }
          ctx.fillStyle = isActionSelected ? '#ffcc44' : '#888';
          ctx.fillText(this.actions[a], detailX + 22, ay);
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

  // ── 辅助方法 ──

  private renderComparisonPanel(
    ctx: CanvasRenderingContext2D, player: Player, item: DisplayItem,
    x: number, y: number, w: number
  ): number {
    const bonusLabels: Record<string, string> = {
      maxHP: '最大HP', maxStamina: '最大体力', maxEquipLoad: '最大装备重量',
      strength: '力量', dexterity: '敏捷', intelligence: '智力', faith: '信仰',
      defense: '防御力', staminaRecovery: '体力恢复', soulBonus: '灵魂获取',
    };

    if (item.type === 'weapon') {
      const currentId = player.equipment.weapon1;
      if (!currentId) return y;
      const current = getWeaponData(currentId);
      if (!current) return y;
      const curDmg = EquipmentSystem.getWeaponDamageWithReinforce(player, currentId);

      ctx.fillStyle = '#aaa';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('── 对比当前武器 ──', x, y);
      y += 18;
      ctx.font = '11px sans-serif';

      // 伤害对比
      const dmgDiff = (item.damage ?? 0) - curDmg;
      ctx.fillStyle = '#aaa';
      ctx.fillText(`伤害: ${curDmg}`, x, y);
      ctx.fillStyle = dmgDiff > 0 ? '#44cc44' : dmgDiff < 0 ? '#cc4444' : '#888';
      ctx.fillText(`→ ${item.damage} (${dmgDiff >= 0 ? '+' : ''}${dmgDiff})`, x + w * 0.45, y);
      y += 14;

      // 重量对比
      const wDiff = (item.weight ?? 0) - current.weight;
      ctx.fillStyle = '#aaa';
      ctx.fillText(`重量: ${current.weight}`, x, y);
      ctx.fillStyle = wDiff < 0 ? '#44cc44' : wDiff > 0 ? '#cc4444' : '#888';
      ctx.fillText(`→ ${item.weight} (${wDiff >= 0 ? '+' : ''}${wDiff.toFixed(1)})`, x + w * 0.45, y);
      y += 6;
    } else if (item.type === 'armor') {
      const armorData = getArmorData(item.id);
      if (!armorData) return y;
      const currentId = player.equipment[armorData.slot];
      if (!currentId) return y;
      const current = getArmorData(currentId);
      if (!current) return y;

      ctx.fillStyle = '#aaa';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('── 对比当前防具 ──', x, y);
      y += 18;
      ctx.font = '11px sans-serif';

      // 防御对比
      const defDiff = (item.defense ?? 0) - current.defense;
      ctx.fillStyle = '#aaa';
      ctx.fillText(`防御: ${current.defense}`, x, y);
      ctx.fillStyle = defDiff > 0 ? '#44cc44' : defDiff < 0 ? '#cc4444' : '#888';
      ctx.fillText(`→ ${item.defense} (${defDiff >= 0 ? '+' : ''}${defDiff})`, x + w * 0.45, y);
      y += 14;

      // 重量对比
      const wDiff = (item.weight ?? 0) - current.weight;
      ctx.fillStyle = '#aaa';
      ctx.fillText(`重量: ${current.weight}`, x, y);
      ctx.fillStyle = wDiff < 0 ? '#44cc44' : wDiff > 0 ? '#cc4444' : '#888';
      ctx.fillText(`→ ${item.weight} (${wDiff >= 0 ? '+' : ''}${wDiff.toFixed(1)})`, x + w * 0.45, y);
      y += 6;
    } else if (item.type === 'ring') {
      const currentId = player.equipment.ring1;
      if (!currentId) return y;
      const currentRing = getRingData(currentId);
      const newRing = getRingData(item.id);
      if (!currentRing || !newRing) return y;

      ctx.fillStyle = '#aaa';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('── 对比当前戒指 ──', x, y);
      y += 18;
      ctx.font = '11px sans-serif';

      // 显示新戒指有而当前没有的加成，或数值更高的加成
      const allKeys = new Set([...Object.keys(newRing.bonus), ...Object.keys(currentRing.bonus)]);
      for (const key of allKeys) {
        const label = bonusLabels[key] ?? key;
        const curVal = (currentRing.bonus as Record<string, number>)[key] ?? 0;
        const newVal = (newRing.bonus as Record<string, number>)[key] ?? 0;
        const diff = newVal - curVal;
        if (diff === 0) continue;
        ctx.fillStyle = '#aaa';
        const curDisplay = key === 'soulBonus' ? `${(curVal * 100).toFixed(0)}%` : `${curVal}`;
        const newDisplay = key === 'soulBonus' ? `${(newVal * 100).toFixed(0)}%` : `${newVal}`;
        ctx.fillText(`${label}: ${curDisplay}`, x, y);
        ctx.fillStyle = diff > 0 ? '#44cc44' : '#cc4444';
        ctx.fillText(`→ ${newDisplay}`, x + w * 0.45, y);
        y += 14;
      }
      y += 6;
    }
    return y;
  }

  private getTypeColor(type: string, source: string): string {
    if (source === 'equipment') return type === 'ring' ? '#cc88ff' : '#4488cc';
    switch (type) {
      case 'consumable': return '#44cc44';
      case 'soul': return '#ffcc44';
      case 'material': return '#cc8844';
      case 'key': return '#cc44cc';
      case 'humanity': return '#ff88cc';
      case 'ring': return '#cc88ff';
      default: return '#888';
    }
  }

  private getTypeLabel(type: string, source: string): string {
    if (source === 'equipment') {
      const labels: Record<string, string> = {
        weapon: '武器（已装备）',
        armor: '防具（已装备）',
        ring: '戒指（已装备）',
      };
      return labels[type] ?? '已装备';
    }
    const labels: Record<string, string> = {
      consumable: '消耗品',
      soul: '灵魂道具',
      material: '材料',
      key: '关键物品',
      humanity: '人性',
    };
    return labels[type] ?? type;
  }

  private getEffectLabel(type: string, value: number): string {
    switch (type) {
      case 'heal': return `恢复 ${value} 生命值`;
      case 'restore-stamina': return `恢复 ${value} 体力`;
      case 'gain-souls': return `获得 ${value} 灵魂`;
      case 'gain-humanity': return `获得 ${value} 人性`;
      case 'cure-poison': return '解除中毒';
      default: return `${type}: ${value}`;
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
