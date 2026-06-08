import type { EquipmentSlots, WeaponData, ArmorData } from '../types';
import type { Player } from '../entities/player';
import { InventorySystem } from './inventory';

// 武器数据缓存（由外部注入）
let weaponDataCache: Map<string, WeaponData> = new Map();
let armorDataCache: Map<string, ArmorData> = new Map();

export function setWeaponDataCache(data: WeaponData[]): void {
  weaponDataCache = new Map(data.map((w) => [w.id, w]));
}

export function setArmorDataCache(data: ArmorData[]): void {
  armorDataCache = new Map(data.map((a) => [a.id, a]));
}

export function getWeaponData(id: string): WeaponData | null {
  return weaponDataCache.get(id) ?? null;
}

export function getArmorData(id: string): ArmorData | null {
  return armorDataCache.get(id) ?? null;
}

export class EquipmentSystem {
  // 装备武器
  static equipWeapon(player: Player, weaponId: string, slot: 'weapon1' | 'weapon2' = 'weapon1'): boolean {
    const weapon = getWeaponData(weaponId);
    if (!weapon) return false;
    if (weapon.weight > player.stats.maxEquipLoad - EquipmentSystem.getEquippedWeight(player) + (player.equipment[slot] ? getWeaponData(player.equipment[slot]!)?.weight ?? 0 : 0)) {
      return false;
    }
    player.equipment[slot] = weaponId;
    return true;
  }

  // 卸下装备
  static unequip(player: Player, slot: keyof EquipmentSlots): void {
    player.equipment[slot] = null;
  }

  // 装备防具
  static equipArmor(player: Player, armorId: string): boolean {
    const armor = getArmorData(armorId);
    if (!armor) return false;

    // 检查重量限制
    const currentSlotWeight = player.equipment[armor.slot] ? (getArmorData(player.equipment[armor.slot]!)?.weight ?? 0) : 0;
    const addedWeight = armor.weight - currentSlotWeight;
    if (addedWeight > 0 && EquipmentSystem.getEquippedWeight(player) + addedWeight > player.stats.maxEquipLoad) {
      return false;
    }

    player.equipment[armor.slot] = armorId;
    return true;
  }

  // 获取当前装备总重量
  static getEquippedWeight(player: Player): number {
    let total = 0;
    const eq = player.equipment;

    if (eq.weapon1) total += getWeaponData(eq.weapon1)?.weight ?? 0;
    if (eq.weapon2) total += getWeaponData(eq.weapon2)?.weight ?? 0;
    if (eq.helmet) total += getArmorData(eq.helmet)?.weight ?? 0;
    if (eq.chest) total += getArmorData(eq.chest)?.weight ?? 0;
    if (eq.gloves) total += getArmorData(eq.gloves)?.weight ?? 0;
    if (eq.boots) total += getArmorData(eq.boots)?.weight ?? 0;

    return total;
  }

  // 获取重量比率
  static getWeightRatio(player: Player): number {
    return EquipmentSystem.getEquippedWeight(player) / player.stats.maxEquipLoad;
  }

  // 获取翻滚类型
  static getRollType(weightRatio: number): 'fast' | 'medium' | 'slow' | 'none' {
    if (weightRatio > 1.0) return 'none';
    if (weightRatio > 0.7) return 'slow';
    if (weightRatio > 0.3) return 'medium';
    return 'fast';
  }

  // 获取当前武器数据
  static getCurrentWeapon(player: Player): WeaponData | null {
    const weaponId = player.equipment.weapon1;
    return weaponId ? getWeaponData(weaponId) : null;
  }

  // 切换武器槽
  static switchWeaponSlot(player: Player): void {
    const temp = player.equipment.weapon1;
    player.equipment.weapon1 = player.equipment.weapon2;
    player.equipment.weapon2 = temp;
  }

  // 获取总防御力
  static getTotalDefense(player: Player): number {
    let total = 0;
    const eq = player.equipment;
    if (eq.helmet) total += getArmorData(eq.helmet)?.defense ?? 0;
    if (eq.chest) total += getArmorData(eq.chest)?.defense ?? 0;
    if (eq.gloves) total += getArmorData(eq.gloves)?.defense ?? 0;
    if (eq.boots) total += getArmorData(eq.boots)?.defense ?? 0;
    return total;
  }

  // ── 武器强化 ──

  /** 获取强化所需楔形石碎片数量（+1=1, +2=2, ..., +10=10） */
  static getReinforceCost(currentLevel: number): number {
    return currentLevel + 1;
  }

  /** 获取武器当前强化等级 */
  static getWeaponReinforceLevel(player: Player, weaponId: string): number {
    return player.weaponReinforceLevels.get(weaponId) ?? 0;
  }

  /** 获取强化后的武器伤害 */
  static getWeaponDamageWithReinforce(player: Player, weaponId: string): number {
    const weapon = getWeaponData(weaponId);
    if (!weapon) return 0;
    const level = EquipmentSystem.getWeaponReinforceLevel(player, weaponId);
    return Math.floor(weapon.damage * (1 + level * 0.1));
  }

  /** 强化武器，返回是否成功 */
  static reinforceWeapon(player: Player, weaponId: string): boolean {
    const weapon = getWeaponData(weaponId);
    if (!weapon) return false;

    const currentLevel = EquipmentSystem.getWeaponReinforceLevel(player, weaponId);
    if (currentLevel >= 10) return false;

    const cost = EquipmentSystem.getReinforceCost(currentLevel);
    if (!InventorySystem.hasItem(player.inventory, 'titanite-shard')) return false;
    if (InventorySystem.getItemCount(player.inventory, 'titanite-shard') < cost) return false;

    InventorySystem.removeItem(player.inventory, 'titanite-shard', cost);
    player.weaponReinforceLevels.set(weaponId, currentLevel + 1);
    return true;
  }
}
