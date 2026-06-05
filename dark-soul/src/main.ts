import { GameEngine } from './core/engine';
import { Player } from './entities/player';
import { Enemy } from './entities/enemy';
import { Boss } from './entities/boss';
import { ItemDrop } from './entities/item-drop';
import { Level01 } from './levels/level-01';
import { setWeaponDataCache } from './systems/equipment';
import { setItemDataCache, InventorySystem } from './systems/inventory';
import { setDialogDataCache } from './ui/dialog';
import { vec2Normalize, vec2Sub } from './utils/math';

import weaponsData from './data/weapons.json';
import itemsData from './data/items.json';
import dialogsData from './data/dialogs.json';

async function main() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.width = 1280;
  canvas.height = 720;

  const engine = new GameEngine(canvas);
  await engine.init();

  // 加载数据缓存
  setWeaponDataCache(weaponsData as any);
  setItemDataCache(itemsData as any);
  setDialogDataCache(dialogsData as any);

  // 新游戏回调
  engine.onStartGame = async () => {
    await startNewGame(engine);
  };

  // 继续游戏回调
  engine.onContinueGame = async () => {
    const saveData = engine.saveSystem.load(0);
    if (saveData) {
      await startNewGame(engine);
      const player = engine.getPlayer() as Player | null;
      if (player) {
        engine.saveSystem.applySaveData(engine, saveData);
        engine.camera.follow(player.position);
      }
    } else {
      await startNewGame(engine);
    }
  };

  engine.start();
}

async function startNewGame(engine: GameEngine): Promise<void> {
  engine.entities.length = 0;
  engine.traps.length = 0;

  const level = new Level01();
  await level.load(engine);
  engine.setLevel(level);

  const player = new Player(level.spawnPoint);
  player.inventory.push({ itemId: 'estus-flask', quantity: 1 });
  player.inventory.push({ itemId: 'soul-of-lost-undead', quantity: 3 });
  engine.addEntity(player);

  // 玩家受伤效果
  const origPlayerTakeDamage = player.takeDamage.bind(player);
  player.takeDamage = function (amount: number, source?: any) {
    const prevHP = this.hp;
    origPlayerTakeDamage(amount, source);
    const actualDamage = prevHP - this.hp;
    if (actualDamage > 0) {
      engine.damageNumbers.spawn(this.position, actualDamage, 'player');
      engine.particles.emitBlood(
        this.position,
        source ? this.directionTo(source) : { x: 0, y: -1 }
      );
      engine.camera.shake(4, 150);
    }
  };

  // 对所有敌人挂效果钩子
  for (const entity of engine.entities) {
    if (entity instanceof Boss) {
      hookBossEffects(entity, engine);
    } else if (entity instanceof Enemy) {
      hookEnemyEffects(entity, engine);
    }
  }

  // 物品拾取逻辑
  const origUpdate = engine['updatePlaying'].bind(engine);
  engine['updatePlaying'] = function (dt: number, player: any) {
    origUpdate(dt, player);

    // 检测物品拾取
    if (player && !player.isDead()) {
      for (const entity of engine.entities) {
        if (entity instanceof ItemDrop && entity.active) {
          if (entity.distanceTo(player) < 24) {
            const added = InventorySystem.addItem(player.inventory, entity.itemId, entity.quantity);
            if (added) {
              entity.collect(player);
              engine.particles.emitSoulOrb(entity.position);
            }
          }
        }
      }
    }
  };

  engine.camera.follow(player.position);
  engine.gameState = 'playing';
}

function hookEnemyEffects(enemy: Enemy, engine: GameEngine): void {
  const origTakeDamage = enemy.takeDamage.bind(enemy);
  enemy.takeDamage = function (amount: number, source?: any) {
    const prevHP = this.hp;
    origTakeDamage(amount, source);
    const actualDamage = prevHP - this.hp;
    if (actualDamage > 0) {
      const isCrit = actualDamage > 60;
      engine.damageNumbers.spawn(this.position, actualDamage, isCrit ? 'critical' : 'normal');
      engine.particles.emitBlood(
        this.position,
        source ? vec2Normalize(vec2Sub(this.position, source.position)) : { x: 0, y: -1 }
      );
      if (isCrit) engine.camera.shake(6, 100);
    }
    if (this.isDead() && source instanceof Player) {
      source.stats.heldSouls += this.soulsReward;
      engine.particles.emitSoulOrb(this.position);
    }
  };
}

function hookBossEffects(boss: Boss, engine: GameEngine): void {
  const origTakeDamage = boss.takeDamage.bind(boss);
  boss.takeDamage = function (amount: number, source?: any) {
    const prevHP = this.hp;
    origTakeDamage(amount, source);
    const actualDamage = prevHP - this.hp;
    if (actualDamage > 0) {
      engine.damageNumbers.spawn(this.position, actualDamage, 'critical');
      engine.particles.emitBlood(
        this.position,
        source ? vec2Normalize(vec2Sub(this.position, source.position)) : { x: 0, y: -1 }
      );
      engine.camera.shake(8, 120);
    }
    if (this.isDead() && source instanceof Player) {
      source.stats.heldSouls += this.soulsReward;
      engine.particles.emitSoulOrb(this.position);
    }
  };
}

main().catch(console.error);
