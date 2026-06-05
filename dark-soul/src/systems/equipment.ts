import type { EquipmentSlots, WeaponData, ArmorData } from '../types';
import type { Player } from '../entities/player';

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
}
