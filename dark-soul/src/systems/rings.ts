import type { RingData, EquipmentSlots } from '../types';
import type { Player } from '../entities/player';

/** 戒指数据缓存（由外部注入） */
let ringDataCache: Map<string, RingData> = new Map();

export function setRingDataCache(data: RingData[]): void {
  ringDataCache = new Map(data.map((r) => [r.id, r]));
}

export function getRingData(id: string): RingData | null {
  return ringDataCache.get(id) ?? null;
}

export function getAllRings(): RingData[] {
  return [...ringDataCache.values()];
}

/**
 * 戒指效果系统 - 管理戒指装备/卸下及属性加成。
 */
export class RingSystem {
  /** 装备戒指到指定槽位 */
  static equipRing(player: Player, ringId: string, slot: 'ring1' | 'ring2'): boolean {
    const ring = getRingData(ringId);
    if (!ring) return false;
    player.equipment[slot] = ringId;
    RingSystem.recalculateRingBonuses(player);
    return true;
  }

  /** 卸下戒指 */
  static unequipRing(player: Player, slot: 'ring1' | 'ring2'): boolean {
    if (!player.equipment[slot]) return false;
    player.equipment[slot] = null;
    RingSystem.recalculateRingBonuses(player);
    return true;
  }

  /** 获取已装备戒指的总加成 */
  static getRingBonuses(player: Player): RingData['bonus'] {
    const bonuses: Record<string, number> = {};
    for (const slot of ['ring1', 'ring2'] as const) {
      const ringId = player.equipment[slot];
      if (!ringId) continue;
      const ring = getRingData(ringId);
      if (!ring) continue;
      for (const [key, value] of Object.entries(ring.bonus)) {
        bonuses[key] = (bonuses[key] ?? 0) + (value as number);
      }
    }
    return bonuses as RingData['bonus'];
  }

  /** 应用戒指加成到玩家属性（基于 baseStats 重新计算） */
  static recalculateRingBonuses(player: Player): void {
    const bonuses = RingSystem.getRingBonuses(player);

    // 重置到基础值（如果没有基础值记录，则使用当前值作为基础）
    if (!player._baseStats) {
      player._baseStats = { ...player.stats };
    }

    const base = player._baseStats;
    player.stats.maxHP = base.maxHP + (bonuses.maxHP ?? 0);
    player.stats.maxStamina = base.maxStamina + (bonuses.maxStamina ?? 0);
    player.stats.maxEquipLoad = base.maxEquipLoad + (bonuses.maxEquipLoad ?? 0);
    player.stats.strength = base.strength + (bonuses.strength ?? 0);
    player.stats.dexterity = base.dexterity + (bonuses.dexterity ?? 0);
    player.stats.intelligence = base.intelligence + (bonuses.intelligence ?? 0);
    player.stats.faith = base.faith + (bonuses.faith ?? 0);

    // 体力恢复加成（通过扩展属性存储）
    (player as any)._ringStaminaRecovery = bonuses.staminaRecovery ?? 0;
    (player as any)._ringDefense = bonuses.defense ?? 0;
    (player as any)._ringSoulBonus = bonuses.soulBonus ?? 0;

    // 确保当前 HP 不超过新的 maxHP
    player.hp = Math.min(player.hp, player.stats.maxHP);
  }
}
