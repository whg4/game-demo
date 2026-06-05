import { GameEngine } from './core/engine';
import { Player } from './entities/player';
import { Enemy } from './entities/enemy';
import { Bonfire } from './entities/bonfire';
import { setWeaponDataCache } from './systems/equipment';
import { setItemDataCache } from './systems/inventory';
import { vec2Normalize, vec2Sub } from './utils/math';
import type { EnemyData } from './types';

import weaponsData from './data/weapons.json';
import itemsData from './data/items.json';
import enemiesData from './data/enemies.json';

async function main() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.width = 1280;
  canvas.height = 720;

  const engine = new GameEngine(canvas);
  await engine.init();

  // 加载数据缓存
  setWeaponDataCache(weaponsData as any);
  setItemDataCache(itemsData as any);

  // 创建玩家
  const player = new Player({ x: 640, y: 400 });
  // 给玩家初始物品
  player.inventory.push({ itemId: 'estus-flask', quantity: 1 });
  player.inventory.push({ itemId: 'soul-of-lost-undead', quantity: 3 });
  engine.addEntity(player);

  // 创建篝火
  const bonfire1 = new Bonfire({ x: 640, y: 500 }, 'bonfire-01', '灰烬墓穴篝火');
  bonfire1.isActivated = true;
  engine.addEntity(bonfire1);

  // 创建测试敌人（使用数据文件）
  const soldierData = (enemiesData as any[]).find((e: any) => e.id === 'undead-soldier') as EnemyData;
  const skeletonData = (enemiesData as any[]).find((e: any) => e.id === 'skeleton') as EnemyData;

  const enemy1 = new Enemy({ x: 400, y: 200 }, soldierData, [
    { x: 400, y: 200 },
    { x: 500, y: 200 },
  ]);
  engine.addEntity(enemy1);

  const enemy2 = new Enemy({ x: 900, y: 300 }, soldierData, [
    { x: 900, y: 300 },
    { x: 800, y: 250 },
  ]);
  engine.addEntity(enemy2);

  const enemy3 = new Enemy({ x: 500, y: 550 }, skeletonData, [
    { x: 500, y: 550 },
    { x: 600, y: 600 },
  ]);
  engine.addEntity(enemy3);

  const enemy4 = new Enemy({ x: 800, y: 500 }, skeletonData, [
    { x: 800, y: 500 },
    { x: 700, y: 550 },
  ]);
  engine.addEntity(enemy4);

  // ── 战斗效果钩子 ──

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
    if (entity instanceof Enemy) {
      const origEnemyTakeDamage = entity.takeDamage.bind(entity);
      entity.takeDamage = function (amount: number, source?: any) {
        const prevHP = this.hp;
        origEnemyTakeDamage(amount, source);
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
  }

  engine.camera.follow(player.position);
  engine.gameState = 'playing';
  engine.start();
}

main().catch(console.error);
