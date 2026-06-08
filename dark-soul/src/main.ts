import { GameEngine } from './core/engine';
import { Player } from './entities/player';
import { Enemy } from './entities/enemy';
import { Boss } from './entities/boss';
import { ItemDrop } from './entities/item-drop';
import { Level01 } from './levels/level-01';
import { Level02 } from './levels/level-02';
import { setWeaponDataCache } from './systems/equipment';
import { setItemDataCache, InventorySystem, getItemData } from './systems/inventory';
import { setDialogDataCache } from './ui/dialog';
import { vec2Normalize, vec2Sub } from './utils/math';
import type { Level } from './levels/level';

import weaponsData from './data/weapons.json';
import itemsData from './data/items.json';
import dialogsData from './data/dialogs.json';

async function main() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.width = 1280;
  canvas.height = 720;

  const engine = new GameEngine(canvas);
  await engine.init();

  setWeaponDataCache(weaponsData as any);
  setItemDataCache(itemsData as any);
  setDialogDataCache(dialogsData as any);

  engine.onStartGame = async () => { await startNewGame(engine); };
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

  // 关卡传送
  engine.onLevelTransition = async (levelId: string) => {
    const player = engine.getPlayer() as Player | null;
    if (!player) return;

    // 保存玩家状态
    const playerState = {
      stats: { ...player.stats },
      equipment: { ...player.equipment },
      inventory: player.inventory.map((i) => ({ ...i })),
      hp: player.hp,
      stamina: player.stamina,
    };

    // 加载新关卡
    engine.entities.length = 0;
    engine.traps.length = 0;

    const level = createLevel(levelId);
    await level.load(engine);
    engine.setLevel(level);

    // 恢复玩家
    const newPlayer = new Player(level.spawnPoint);
    Object.assign(newPlayer.stats, playerState.stats);
    Object.assign(newPlayer.equipment, playerState.equipment);
    newPlayer.inventory = playerState.inventory;
    newPlayer.hp = playerState.hp;
    newPlayer.maxHP = playerState.stats.maxHP;
    newPlayer.stamina = playerState.stamina;
    engine.addEntity(newPlayer);

    // 重新挂钩子
    for (const entity of engine.entities) {
      if (entity instanceof Boss) hookBossEffects(entity, engine);
      else if (entity instanceof Enemy) hookEnemyEffects(entity, engine);
    }

    // 物品拾取钩子
    hookItemPickup(engine);

    engine.camera.follow(newPlayer.position);
    engine.gameState = 'playing';
    engine.screenHints.show(`进入 ${level.name}`, '#cc8822');
  };

  engine.start();
}

function createLevel(id: string): Level {
  switch (id) {
    case 'level-01': return new Level01();
    case 'level-02': return new Level02();
    default: return new Level01();
  }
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

  for (const entity of engine.entities) {
    if (entity instanceof Boss) hookBossEffects(entity, engine);
    else if (entity instanceof Enemy) hookEnemyEffects(entity, engine);
  }

  hookItemPickup(engine);

  engine.camera.follow(player.position);
  engine.gameState = 'playing';
  engine.screenHints.show('欢迎来到火焰链接之墓穴', '#cc8822');
  setTimeout(() => engine.screenHints.show('寻找篝火休息，小心前方的敌人', '#888'), 3000);
}

function hookItemPickup(engine: GameEngine): void {
  const origUpdate = engine['updatePlaying'].bind(engine);
  engine['updatePlaying'] = function (dt: number, pl: any) {
    origUpdate(dt, pl);
    if (pl && !pl.isDead()) {
      for (const entity of engine.entities) {
        if (entity instanceof ItemDrop && entity.active) {
          if (entity.distanceTo(pl) < 24) {
            const added = InventorySystem.addItem(pl.inventory, entity.itemId, entity.quantity);
            if (added) {
              const data = getItemData(entity.itemId);
              engine.screenHints.show(`获得 ${data?.name ?? entity.itemId}${entity.quantity > 1 ? ' ×' + entity.quantity : ''}`, '#dda520');
              entity.collect(pl);
              engine.particles.emitSoulOrb(entity.position);
            }
          }
        }
      }
    }
  };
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
      engine.screenHints.show(`击败 ${this.enemyData.name}，获得 ${this.soulsReward} 灵魂`, '#cc8822');
      // 掉落物品
      const drops = this.rollDrops();
      for (const drop of drops) {
        const itemDrop = new ItemDrop(
          { x: this.position.x + (Math.random() - 0.5) * 20, y: this.position.y + (Math.random() - 0.5) * 20 },
          drop.itemId,
          drop.quantity
        );
        engine.addEntity(itemDrop);
      }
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
      engine.screenHints.show(`击败了 Boss: ${this.enemyData.name}！获得 ${this.soulsReward} 灵魂`, '#ffcc44');
    }
  };
}

main().catch(console.error);
