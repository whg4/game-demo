import type { SaveData } from '../types';
import type { GameEngine } from '../core/engine';
import { Player } from '../entities/player';
import { Bonfire } from '../entities/bonfire';
import { Lever, Gate } from '../entities/lever';
import { HiddenWall } from '../entities/hidden-wall';
import { SummonSign } from '../entities/summon';

/** 存档系统 — LocalStorage 多槽位存档/读档，支持存档数据序列化 */
export class SaveSystem {
  private storageKey = 'dark-souls-web-save';

  save(slot: number, data: SaveData): void {
    try {
      localStorage.setItem(`${this.storageKey}-${slot}`, JSON.stringify(data));
    } catch (e) {
      console.error('Save failed:', e);
    }
  }

  load(slot: number): SaveData | null {
    try {
      const raw = localStorage.getItem(`${this.storageKey}-${slot}`);
      if (!raw) return null;
      const data = JSON.parse(raw) as SaveData;
      if (data.version !== '1.0.0') {
        console.warn('Save version mismatch');
        return null;
      }
      return data;
    } catch (e) {
      console.error('Load failed:', e);
      return null;
    }
  }

  deleteSave(slot: number): void {
    localStorage.removeItem(`${this.storageKey}-${slot}`);
  }

  hasSave(slot: number): boolean {
    return localStorage.getItem(`${this.storageKey}-${slot}`) !== null;
  }

  getSaveSummary(slot: number): { exists: boolean; level?: number; souls?: number; timestamp?: number } | null {
    const data = this.load(slot);
    if (!data) return null;
    return {
      exists: true,
      level: data.player.stats.level,
      souls: data.player.stats.heldSouls,
      timestamp: data.timestamp,
    };
  }

  buildSaveData(engine: GameEngine): SaveData | null {
    const player = engine.getPlayer() as Player | null;
    if (!player) return null;

    const levelId = engine.currentLevelId;

    // 收集已激活篝火（含位置）
    const activatedBonfires = engine.entities
      .filter((e): e is Bonfire => e instanceof Bonfire && e.isActivated)
      .map((b) => ({ id: b.bonfireId, name: b.name, levelId, position: { x: b.position.x, y: b.position.y } }));

    // 合并全局篝火注册表
    for (const [id, bonfire] of engine.globalBonfires) {
      if (!activatedBonfires.find(b => b.id === id)) {
        activatedBonfires.push({ id: bonfire.id, name: bonfire.name, levelId: bonfire.levelId, position: bonfire.position });
      }
    }

    // 收集武器强化等级
    const reinforceLevels: Record<string, number> = {};
    player.weaponReinforceLevels.forEach((level, id) => {
      reinforceLevels[id] = level;
    });

    return {
      version: '1.0.0',
      timestamp: Date.now(),
      player: {
        stats: { ...player.stats },
        equipment: { ...player.equipment },
        inventory: player.inventory.map((i) => ({ ...i })),
        position: { ...player.position },
        currentLevel: levelId,
        weaponReinforceLevels: reinforceLevels,
        humanity: player.humanity,
        isHuman: player.isHuman,
      },
      bonfires: activatedBonfires,
      defeatedEnemies: engine.entities
        .filter((e) => e.isDead() && e.collisionLayer === 'enemy')
        .map((e) => e.id),
      openedChests: [],
      unlockedShortcuts: engine.entities
        .filter((e): e is Lever => e instanceof Lever && e.isActivated)
        .map((l) => l.leverId),
      revealedWalls: engine.entities
        .filter((e): e is HiddenWall => e instanceof HiddenWall && e.isRevealed)
        .map((w) => w.wallId),
      usedSummons: engine.entities
        .filter((e): e is SummonSign => e instanceof SummonSign && e.isUsed)
        .map((s) => s.signId),
      bloodstain: player.bloodstain
        ? { position: { ...player.bloodstain.position }, souls: player.bloodstain.souls, levelId }
        : null,
    };
  }

  autoSave(engine: GameEngine): void {
    const data = this.buildSaveData(engine);
    if (data) {
      this.save(0, data);
    }
  }

  applySaveData(engine: GameEngine, data: SaveData): void {
    const player = engine.getPlayer() as Player | null;
    if (!player) return;

    Object.assign(player.stats, data.player.stats);
    Object.assign(player.equipment, data.player.equipment);
    player.inventory = data.player.inventory.map((i) => ({ ...i }));
    player.position = { ...data.player.position };
    player.respawnPoint = { ...data.player.position };

    if (data.bloodstain) {
      player.bloodstain = {
        position: { ...data.bloodstain.position },
        souls: data.bloodstain.souls,
      };
    } else {
      player.bloodstain = null;
    }

    // 恢复武器强化等级
    if (data.player.weaponReinforceLevels) {
      player.weaponReinforceLevels = new Map(Object.entries(data.player.weaponReinforceLevels));
    }

    // 恢复人性状态
    if (data.player.humanity !== undefined) {
      player.humanity = data.player.humanity;
    }
    if (data.player.isHuman !== undefined) {
      player.isHuman = data.player.isHuman;
    }

    // 恢复捷径状态
    if (data.unlockedShortcuts) {
      for (const entity of engine.entities) {
        if (entity instanceof Lever && data.unlockedShortcuts.includes(entity.leverId)) {
          entity.isActivated = true;
          // 静默打开对应门（不触发提示音效）
          for (const gate of engine.entities) {
            if (gate instanceof Gate && gate.gateId === entity.targetGateId) {
              gate.open();
              break;
            }
          }
        }
      }
    }

    // 恢复隐藏墙状态
    if (data.revealedWalls) {
      for (const entity of engine.entities) {
        if (entity instanceof HiddenWall && data.revealedWalls.includes(entity.wallId)) {
          entity.setRevealedState(true);
        }
      }
    }

    // 恢复召唤符状态
    if (data.usedSummons) {
      for (const entity of engine.entities) {
        if (entity instanceof SummonSign && data.usedSummons.includes(entity.signId)) {
          entity.setUsedState(true);
        }
      }
    }

    // 重新计算派生属性
    player.maxHP = player.stats.maxHP;
    player.hp = player.stats.maxHP;
    player.stamina = player.stats.maxStamina;
  }
}
