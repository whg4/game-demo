import type { SaveData } from '../types';
import type { GameEngine } from '../core/engine';
import { Player } from '../entities/player';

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

    return {
      version: '1.0.0',
      timestamp: Date.now(),
      player: {
        stats: { ...player.stats },
        equipment: { ...player.equipment },
        inventory: player.inventory.map((i) => ({ ...i })),
        position: { ...player.position },
        currentLevel: 'level-01',
      },
      bonfires: [],
      defeatedEnemies: engine.entities
        .filter((e) => e.isDead() && e.collisionLayer === 'enemy')
        .map((e) => e.id),
      openedChests: [],
      unlockedShortcuts: [],
      bloodstain: player.bloodstain
        ? { position: { ...player.bloodstain.position }, souls: player.bloodstain.souls, levelId: 'level-01' }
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

    // 重新计算派生属性
    player.maxHP = player.stats.maxHP;
    player.hp = player.stats.maxHP;
    player.stamina = player.stats.maxStamina;
  }
}
