import { GameEngine } from './core/engine';
import { Player } from './entities/player';
import { Enemy } from './entities/enemy';
import { Boss } from './entities/boss';
import { Bonfire } from './entities/bonfire';
import { ItemDrop } from './entities/item-drop';
import { Level01 } from './levels/level-01';
import { Level02 } from './levels/level-02';
import { Level03 } from './levels/level-03';
import { Level04 } from './levels/level-04';
import { Level05 } from './levels/level-05';
import { LevelHub } from './levels/level-hub';
import { setWeaponDataCache, getWeaponData, EquipmentSystem } from './systems/equipment';
import { setArmorDataCache, getArmorData } from './systems/equipment';
import { setItemDataCache, InventorySystem, getItemData } from './systems/inventory';
import { createDefaultQuests } from './systems/quest';
import { setDialogDataCache } from './ui/dialog';
import { setRingDataCache, RingSystem } from './systems/rings';
import { getRingData } from './systems/rings';
import { vec2Normalize, vec2Sub } from './utils/math';
import type { Level } from './levels/level';
import type { WeaponData } from './types';
import type { ArmorData } from './types';
import type { ItemData } from './types';
import type { DialogData } from './types';
import type { RingData } from './types';

import weaponsData from './data/weapons.json';
import armorData from './data/armor.json';
import itemsData from './data/items.json';
import dialogsData from './data/dialogs.json';
import ringsData from './data/rings.json';

async function main() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.width = 1280;
  canvas.height = 720;

  // Canvas 自适应缩放
  function resizeCanvas() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    canvas.style.width = `${Math.floor(1280 * scale)}px`;
    canvas.style.height = `${Math.floor(720 * scale)}px`;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  const engine = new GameEngine(canvas);
  await engine.init();

  setWeaponDataCache(weaponsData as WeaponData[]);
  setArmorDataCache(armorData as ArmorData[]);
  setItemDataCache(itemsData as ItemData[]);
  setDialogDataCache(dialogsData as DialogData[]);
  setRingDataCache(ringsData as RingData[]);

  // 用户首次交互后恢复音频上下文
  canvas.addEventListener('click', () => engine.audio.resume(), { once: true });
  canvas.addEventListener('keydown', () => engine.audio.resume(), { once: true });

  // 初始化任务系统
  for (const quest of createDefaultQuests()) {
    engine.questSystem.addQuest(quest);
  }
  engine.questSystem.onQuestComplete = (quest) => {
    engine.screenHints.show(`任务完成: ${quest.name}`, '#ffcc44');
    if (quest.rewards.souls) {
      const player = engine.getPlayer() as Player | null;
      if (player) player.stats.heldSouls += quest.rewards.souls;
    }
  };

  engine.onStartGame = async () => { await startNewGame(engine); };
  engine.onContinueGame = async () => {
    const saveData = engine.saveSystem.load(0);
    if (saveData) {
      // 根据存档加载正确关卡
      const levelId = saveData.player.currentLevel || 'level-01';
      engine.entities.length = 0;
      engine.traps.length = 0;

      const level = createLevel(levelId);
      await level.load(engine);
      engine.setLevel(level);

      const player = new Player(level.spawnPoint);
      player.inventory.push({ itemId: 'estus-flask', quantity: 1 });
      engine.addEntity(player);

      // 恢复存档数据
      engine.saveSystem.applySaveData(engine, saveData);
      RingSystem.recalculateRingBonuses(player);

      // 注册当前关卡篝火到全局表
      for (const entity of engine.entities) {
        if (entity instanceof Bonfire && entity.isActivated) {
          engine.globalBonfires.set(entity.bonfireId, {
            id: entity.bonfireId,
            name: entity.name,
            levelId: levelId,
            position: { x: entity.position.x, y: entity.position.y },
          });
        }
      }

      // 恢复存档中已激活的篝火到全局表
      for (const savedBonfire of saveData.bonfires) {
        if (!engine.globalBonfires.has(savedBonfire.id)) {
          engine.globalBonfires.set(savedBonfire.id, {
            id: savedBonfire.id,
            name: savedBonfire.name,
            levelId: savedBonfire.levelId,
            position: savedBonfire.position ?? { x: 0, y: 0 },
          });
        }
      }

      // 恢复效果钩子
      for (const entity of engine.entities) {
        if (entity instanceof Boss) hookBossEffects(entity, engine);
        else if (entity instanceof Enemy) hookEnemyEffects(entity, engine);
      }
      hookItemPickup(engine);

      engine.camera.follow(player.position);
      engine.gameState = 'playing';
      engine.screenHints.show(`欢迎回来 — ${level.name}`, '#cc8822');
    } else {
      await startNewGame(engine);
    }
  };

  // 关卡传送
  engine.onLevelTransition = async (levelId: string, spawnPosition?: { x: number; y: number }) => {
    const player = engine.getPlayer() as Player | null;
    if (!player) return;

    const playerState = {
      stats: { ...player.stats },
      equipment: { ...player.equipment },
      inventory: player.inventory.map((i) => ({ ...i })),
      hp: player.hp,
      stamina: player.stamina,
      weaponReinforceLevels: new Map(player.weaponReinforceLevels),
      humanity: player.humanity,
      isHuman: player.isHuman,
      bloodstain: player.bloodstain ? { ...player.bloodstain } : null,
    };

    engine.entities.length = 0;
    engine.traps.length = 0;

    const level = createLevel(levelId);
    await level.load(engine);
    engine.setLevel(level);

    // 注册新关卡的篝火到全局表
    for (const entity of engine.entities) {
      if (entity instanceof Bonfire && entity.isActivated) {
        engine.globalBonfires.set(entity.bonfireId, {
          id: entity.bonfireId,
          name: entity.name,
          levelId: levelId,
          position: { x: entity.position.x, y: entity.position.y },
        });
      }
    }

    // 使用指定位置或关卡默认出生点
    const spawnPos = spawnPosition ?? level.spawnPoint;
    const newPlayer = new Player(spawnPos);
    Object.assign(newPlayer.stats, playerState.stats);
    Object.assign(newPlayer.equipment, playerState.equipment);
    newPlayer.inventory = playerState.inventory;
    newPlayer.hp = playerState.hp;
    newPlayer.maxHP = playerState.stats.maxHP;
    newPlayer.stamina = playerState.stamina;
    newPlayer.weaponReinforceLevels = playerState.weaponReinforceLevels;
    newPlayer.humanity = playerState.humanity;
    newPlayer.isHuman = playerState.isHuman;
    newPlayer.bloodstain = playerState.bloodstain;
    RingSystem.recalculateRingBonuses(newPlayer);
    engine.addEntity(newPlayer);

    for (const entity of engine.entities) {
      if (entity instanceof Boss) hookBossEffects(entity, engine);
      else if (entity instanceof Enemy) hookEnemyEffects(entity, engine);
    }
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
    case 'level-03': return new Level03();
    case 'level-04': return new Level04();
    case 'level-05': return new Level05();
    case 'level-hub': return new LevelHub();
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

  // 注册初始篝火到全局表
  for (const entity of engine.entities) {
    if (entity instanceof Bonfire && entity.isActivated) {
      engine.globalBonfires.set(entity.bonfireId, {
        id: entity.bonfireId,
        name: entity.name,
        levelId: 'level-01',
        position: { x: entity.position.x, y: entity.position.y },
      });
    }
  }

  // 玩家受伤效果 + 音效
  const origPlayerTakeDamage = player.takeDamage.bind(player);
  player.takeDamage = function (amount: number, source?: any) {
    const prevHP = this.hp;
    origPlayerTakeDamage(amount, source);
    const actualDamage = prevHP - this.hp;
    if (actualDamage > 0) {
      engine.audio.playSFX('hurt');
      engine.damageNumbers.spawn(this.position, actualDamage, 'player');
      engine.particles.emitBlood(
        this.position,
        source ? this.directionTo(source) : { x: 0, y: -1 }
      );
      engine.camera.shake(4, 150);
    }
  };

  // 玩家攻击音效
  const origLightAttack = player.lightAttack.bind(player);
  player.lightAttack = function () {
    origLightAttack();
    if (this.isAttacking) engine.audio.playSFX('swing-light');
  };
  const origHeavyAttack = player.heavyAttack.bind(player);
  player.heavyAttack = function () {
    origHeavyAttack();
    if (this.isAttacking) engine.audio.playSFX('swing-heavy');
  };
  const origDodge = player.dodge.bind(player);
  player.dodge = function () {
    origDodge();
    if (this.isDodging) engine.audio.playSFX('dodge');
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
  engine.onEntityUpdate = (entities, player) => {
    if (!player || player.isDead()) return;
    for (const entity of entities) {
      if (entity instanceof ItemDrop && entity.active) {
        if (entity.distanceTo(player) < 24) {
          // 先检查是否是武器
          const weaponData = getWeaponData(entity.itemId);
          if (weaponData) {
            let equipped = false;
            if (!player.equipment.weapon2) {
              player.equipment.weapon2 = entity.itemId;
              equipped = true;
            } else {
              equipped = EquipmentSystem.equipWeapon(player, entity.itemId, 'weapon1');
            }
            if (equipped) {
              engine.audio.playSFX('pickup');
              engine.screenHints.show(`获得并装备 ${weaponData.name}`, '#dda520');
              entity.collect(player);
              engine.particles.emitSoulOrb(entity.position);
            }
            continue;
          }

          // 检查是否是防具
          const armorData = getArmorData(entity.itemId);
          if (armorData) {
            const equipped = EquipmentSystem.equipArmor(player, entity.itemId);
            if (equipped) {
              engine.audio.playSFX('pickup');
              engine.screenHints.show(`获得并装备 ${armorData.name}`, '#dda520');
              entity.collect(player);
              engine.particles.emitSoulOrb(entity.position);
            } else {
              engine.screenHints.show(`${armorData.name} 重量超限，无法装备`, '#cc4444');
            }
            continue;
          }

          // 检查是否是戒指
          const ringData = getRingData(entity.itemId);
          if (ringData) {
            const slot = !player.equipment.ring1 ? 'ring1' : 'ring2';
            RingSystem.equipRing(player, entity.itemId, slot);
            engine.audio.playSFX('pickup');
            engine.screenHints.show(`获得并装备 ${ringData.name}`, '#cc88ff');
            entity.collect(player);
            engine.particles.emitSoulOrb(entity.position);
            continue;
          }

          // 普通物品
          const added = InventorySystem.addItem(player.inventory, entity.itemId, entity.quantity);
          if (added) {
            const data = getItemData(entity.itemId);
            engine.audio.playSFX('pickup');
            engine.screenHints.show(`获得 ${data?.name ?? entity.itemId}${entity.quantity > 1 ? ' ×' + entity.quantity : ''}`, '#dda520');
            entity.collect(player);
            engine.particles.emitSoulOrb(entity.position);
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
      engine.audio.playSFX(isCrit ? 'hit-critical' : 'hit');
      engine.damageNumbers.spawn(this.position, actualDamage, isCrit ? 'critical' : 'normal');
      engine.particles.emitBlood(
        this.position,
        source ? vec2Normalize(vec2Sub(this.position, source.position)) : { x: 0, y: -1 }
      );
      if (isCrit) engine.camera.shake(6, 100);
    }
    if (this.isDead() && source instanceof Player) {
      const soulBonus = 1 + (source._ringSoulBonus ?? 0);
      const gainedSouls = Math.floor(this.soulsReward * soulBonus);
      source.stats.heldSouls += gainedSouls;
      engine.particles.emitSoulOrb(this.position);
      engine.screenHints.show(`击败 ${this.enemyData.name}，获得 ${gainedSouls} 灵魂`, '#cc8822');
      engine.questSystem.reportKill(this.enemyData.id);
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
  // 阶段转换音效 + 屏幕闪光
  const origStartPhase = boss.startPhaseTransition.bind(boss);
  boss.startPhaseTransition = function (newPhase) {
    origStartPhase(newPhase);
    engine.audio.playSFX('boss-phase');
    engine.camera.shake(10, 500);
    engine.screenEffects.flashScreen('rgb(255,80,0)', 600);
    engine.screenHints.show(`${boss.enemyData.name} 进入第${newPhase}阶段！`, '#ff4444');
  };

  const origTakeDamage = boss.takeDamage.bind(boss);
  boss.takeDamage = function (amount: number, source?: any) {
    const prevHP = this.hp;
    origTakeDamage(amount, source);
    const actualDamage = prevHP - this.hp;
    if (actualDamage > 0) {
      engine.audio.playSFX('hit-critical');
      engine.damageNumbers.spawn(this.position, actualDamage, 'critical');
      engine.particles.emitBlood(
        this.position,
        source ? vec2Normalize(vec2Sub(this.position, source.position)) : { x: 0, y: -1 }
      );
      engine.camera.shake(8, 120);
    }
    if (this.isDead() && source instanceof Player) {
      const soulBonus = 1 + (source._ringSoulBonus ?? 0);
      const gainedSouls = Math.floor(this.soulsReward * soulBonus);
      source.stats.heldSouls += gainedSouls;
      engine.particles.emitSoulOrb(this.position);
      engine.audio.playSFX('levelup');
      engine.screenHints.show(`击败了 Boss: ${this.enemyData.name}！获得 ${gainedSouls} 灵魂`, '#ffcc44');
      engine.questSystem.reportKill(this.enemyData.id);
    }
  };
}

main().catch(console.error);
