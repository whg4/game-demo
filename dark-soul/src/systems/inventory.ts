import type { InventoryItem, ItemData } from '../types';
import type { Player } from '../entities/player';

// 物品数据缓存
let itemDataCache: Map<string, ItemData> = new Map();

export function setItemDataCache(data: ItemData[]): void {
  itemDataCache = new Map(data.map((i) => [i.id, i]));
}

export function getItemData(id: string): ItemData | null {
  return itemDataCache.get(id) ?? null;
}

export class InventorySystem {
  // 添加物品
  static addItem(inventory: InventoryItem[], itemId: string, quantity: number = 1): boolean {
    const data = getItemData(itemId);
    if (!data) return false;

    if (data.stackable) {
      const existing = inventory.find((i) => i.itemId === itemId);
      if (existing) {
        const canAdd = Math.min(quantity, data.maxStack - existing.quantity);
        if (canAdd <= 0) return false;
        existing.quantity += canAdd;
        return true;
      }
    }

    inventory.push({ itemId, quantity: Math.min(quantity, data.maxStack) });
    return true;
  }

  // 移除物品
  static removeItem(inventory: InventoryItem[], itemId: string, quantity: number = 1): boolean {
    const idx = inventory.findIndex((i) => i.itemId === itemId);
    if (idx === -1) return false;

    const item = inventory[idx];
    if (item.quantity < quantity) return false;

    item.quantity -= quantity;
    if (item.quantity <= 0) {
      inventory.splice(idx, 1);
    }
    return true;
  }

  // 使用物品
  static useItem(player: Player, itemIndex: number): boolean {
    if (itemIndex < 0 || itemIndex >= player.inventory.length) return false;

    const invItem = player.inventory[itemIndex];
    const data = getItemData(invItem.itemId);
    if (!data || !data.effect) return false;

    switch (data.effect.type) {
      case 'heal':
        if (player.hp >= player.maxHP) return false;
        player.heal(data.effect.value);
        break;
      case 'restore-stamina':
        player.stamina = Math.min(player.stats.maxStamina, player.stamina + data.effect.value);
        break;
      case 'gain-souls':
        player.stats.heldSouls += data.effect.value;
        break;
      case 'gain-humanity':
        player.humanity += data.effect.value;
        player.isHuman = true;
        break;
      case 'cure-poison':
        player.isPoisoned = false;
        player.poisonTimer = 0;
        break;
    }

    // 消耗物品
    InventorySystem.removeItem(player.inventory, invItem.itemId, 1);
    return true;
  }

  // 获取物品数量
  static getItemCount(inventory: InventoryItem[], itemId: string): number {
    const item = inventory.find((i) => i.itemId === itemId);
    return item?.quantity ?? 0;
  }

  // 检查是否拥有物品
  static hasItem(inventory: InventoryItem[], itemId: string): boolean {
    return inventory.some((i) => i.itemId === itemId);
  }

  // 排序背包
  static sortInventory(inventory: InventoryItem[]): void {
    inventory.sort((a, b) => {
      const dataA = getItemData(a.itemId);
      const dataB = getItemData(b.itemId);
      if (!dataA || !dataB) return 0;
      if (dataA.type !== dataB.type) return dataA.type.localeCompare(dataB.type);
      return dataA.name.localeCompare(dataB.name);
    });
  }
}
