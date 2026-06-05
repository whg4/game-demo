import type { PlayerStats, WeaponData } from '../types';

export class StatsSystem {
  // 从基础属性计算派生属性
  static calculateDerivedStats(stats: PlayerStats): PlayerStats {
    stats.maxHP = 400 + stats.vitality * 30;
    stats.maxStamina = 80 + stats.endurance * 5;
    stats.maxEquipLoad = 40 + stats.endurance * 2;
    return stats;
  }

  // 计算武器实际伤害（含属性加成）
  static calculateWeaponDamage(weapon: WeaponData, stats: PlayerStats): number {
    const baseDamage = weapon.damage;
    const strBonus = stats.strength * weapon.scaling.str;
    const dexBonus = stats.dexterity * weapon.scaling.dex;
    const intBonus = stats.intelligence * weapon.scaling.int;
    const fthBonus = stats.faith * weapon.scaling.fth;
    return Math.floor(baseDamage + strBonus + dexBonus + intBonus + fthBonus);
  }

  // 升级消耗
  static getLevelUpCost(currentLevel: number): number {
    return currentLevel * 50 + 100;
  }

  // 执行升级
  static levelUp(stats: PlayerStats, statToIncrease: keyof PlayerStats): boolean {
    const cost = StatsSystem.getLevelUpCost(stats.level);
    if (stats.heldSouls < cost) return false;

    const upgradeable = ['vitality', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith'];
    if (!upgradeable.includes(statToIncrease as string)) return false;

    stats.heldSouls -= cost;
    stats.level++;
    (stats as any)[statToIncrease]++;

    StatsSystem.calculateDerivedStats(stats);
    return true;
  }
}
