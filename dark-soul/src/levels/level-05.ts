import { Level } from './level';
import { Tilemap } from './tilemap';
import { Enemy } from '../entities/enemy';
import { Bonfire } from '../entities/bonfire';
import { Boss } from '../entities/boss';
import { ItemDrop } from '../entities/item-drop';
import { Trap } from '../entities/trap';
import { NPC } from '../entities/npc';
import { Portal } from '../entities/portal';
import { Lever, Gate } from '../entities/lever';
import { HiddenWall } from '../entities/hidden-wall';
import { SummonSign } from '../entities/summon';
import type { GameEngine } from '../core/engine';
import type { EnemyData } from '../types';
import enemiesData from '../data/enemies.json';

export class Level05 extends Level {
  constructor() {
    super('level-05', '洛斯里克城堡');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, P = 3, B = 4;
    // 70列 × 50行 — 最终城堡区域
    const mapData: number[][] = this.generateCastleMap();

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 5 * 32 + 16, y: 5 * 32 + 16 };
    this.ambientLight = 0.2;

    // ── 篝火 ──
    const bonfire1 = new Bonfire({ x: 8 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-08', '城堡入口篝火');
    bonfire1.isActivated = true;
    engine.addEntity(bonfire1);

    const bonfire2 = new Bonfire({ x: 35 * 32 + 16, y: 20 * 32 + 16 }, 'bonfire-09', '城堡中庭篝火');
    bonfire2.isActivated = true;
    engine.addEntity(bonfire2);

    const bonfire3 = new Bonfire({ x: 55 * 32 + 16, y: 35 * 32 + 16 }, 'bonfire-10', '王座前篝火');
    bonfire3.isActivated = true;
    engine.addEntity(bonfire3);

    // ── NPC ──
    engine.addEntity(new NPC(
      { x: 6 * 32 + 16, y: 7 * 32 + 16 },
      'castle-npc',
      '无名战士',
      'bonfire-keeper'
    ));

    // ── 敌人数据 ──
    const soldier = (enemiesData as any[]).find((e: any) => e.id === 'undead-soldier') as EnemyData;
    const hollow = (enemiesData as any[]).find((e: any) => e.id === 'hollow') as EnemyData;
    const knight = (enemiesData as any[]).find((e: any) => e.id === 'lothric-knight') as EnemyData;
    const blackKnight = (enemiesData as any[]).find((e: any) => e.id === 'black-knight') as EnemyData;
    const twinPrinces = (enemiesData as any[]).find((e: any) => e.id === 'twin-princes') as EnemyData;

    // ── 城堡入口区 ──
    engine.addEntity(new Enemy({ x: 12 * 32 + 16, y: 6 * 32 + 16 }, soldier, [
      { x: 11 * 32 + 16, y: 6 * 32 + 16 },
      { x: 14 * 32 + 16, y: 6 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 14 * 32 + 16, y: 8 * 32 + 16 }, hollow, [
      { x: 13 * 32 + 16, y: 8 * 32 + 16 },
      { x: 16 * 32 + 16, y: 8 * 32 + 16 },
    ]));

    // ── 城墙走廊 ──
    engine.addEntity(new Enemy({ x: 20 * 32 + 16, y: 10 * 32 + 16 }, knight, [
      { x: 18 * 32 + 16, y: 10 * 32 + 16 },
      { x: 23 * 32 + 16, y: 10 * 32 + 16 },
    ]));

    // 陷阱: 城墙箭矢
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 17 * 32, y: 11 * 32 + 16 },
      triggerArea: { x: 16 * 32, y: 10 * 32, width: 4 * 32, height: 3 * 32 },
      damage: 70,
      cooldown: 3000,
      warningTime: 250,
    }));

    // 物品
    engine.addEntity(new ItemDrop({ x: 19 * 32 + 16, y: 12 * 32 + 16 }, 'titanite-shard', 5));
    engine.addEntity(new ItemDrop({ x: 20 * 32 + 16, y: 12 * 32 + 16 }, 'green-blossom', 3));
    // 戒指掉落: 恩惠戒指
    engine.addEntity(new ItemDrop({ x: 18 * 32 + 16, y: 12 * 32 + 16 }, 'favor-ring', 1));

    // ── 中庭区域 ──
    engine.addEntity(new Enemy({ x: 28 * 32 + 16, y: 15 * 32 + 16 }, knight, [
      { x: 26 * 32 + 16, y: 15 * 32 + 16 },
      { x: 30 * 32 + 16, y: 15 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 30 * 32 + 16, y: 17 * 32 + 16 }, knight, [
      { x: 28 * 32 + 16, y: 17 * 32 + 16 },
      { x: 33 * 32 + 16, y: 17 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 32 * 32 + 16, y: 16 * 32 + 16 }, hollow, [
      { x: 31 * 32 + 16, y: 16 * 32 + 16 },
      { x: 34 * 32 + 16, y: 16 * 32 + 16 },
    ]));

    // 陷阱: 中庭尖刺
    engine.traps.push(new Trap({
      type: 'spike',
      position: { x: 30 * 32 + 16, y: 18 * 32 + 16 },
      triggerArea: { x: 29 * 32, y: 17 * 32, width: 3 * 32, height: 3 * 32 },
      damage: 90,
      cooldown: 2500,
      warningTime: 400,
    }));

    // ── 精英区：黑骑士守卫 ──
    engine.addEntity(new Enemy({ x: 40 * 32 + 16, y: 22 * 32 + 16 }, blackKnight, [
      { x: 38 * 32 + 16, y: 22 * 32 + 16 },
      { x: 43 * 32 + 16, y: 22 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 40 * 32 + 16, y: 23 * 32 + 16 }, 'black-knight-chest', 1));
    engine.addEntity(new ItemDrop({ x: 41 * 32 + 16, y: 23 * 32 + 16 }, 'soul-of-a-brave-warrior', 5));

    // ── 上层走廊 ──
    engine.addEntity(new Enemy({ x: 48 * 32 + 16, y: 25 * 32 + 16 }, knight, [
      { x: 46 * 32 + 16, y: 25 * 32 + 16 },
      { x: 50 * 32 + 16, y: 25 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 50 * 32 + 16, y: 27 * 32 + 16 }, knight, [
      { x: 48 * 32 + 16, y: 27 * 32 + 16 },
      { x: 52 * 32 + 16, y: 27 * 32 + 16 },
    ]));

    // 陷阱: 上层箭矢
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 45 * 32, y: 26 * 32 + 16 },
      triggerArea: { x: 44 * 32, y: 25 * 32, width: 4 * 32, height: 4 * 32 },
      damage: 80,
      cooldown: 2500,
      warningTime: 200,
    }));

    // ── Boss房间前 ──
    engine.addEntity(new Enemy({ x: 58 * 32 + 16, y: 38 * 32 + 16 }, soldier, [
      { x: 56 * 32 + 16, y: 38 * 32 + 16 },
      { x: 60 * 32 + 16, y: 38 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 60 * 32 + 16, y: 39 * 32 + 16 }, hollow, [
      { x: 58 * 32 + 16, y: 39 * 32 + 16 },
      { x: 62 * 32 + 16, y: 39 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 59 * 32 + 16, y: 40 * 32 + 16 }, 'divine-blessing', 2));
    engine.addEntity(new ItemDrop({ x: 60 * 32 + 16, y: 40 * 32 + 16 }, 'titanite-shard', 10));

    // ── 捷径：拉杆开门 ──
    engine.addEntity(new Gate({ x: 35 * 32 + 16, y: 25 * 32 + 16 }, 'gate-05'));
    engine.addEntity(new Lever({ x: 55 * 32 + 16, y: 35 * 32 + 16 }, 'lever-05', 'gate-05'));

    // ── 隐藏墙 ──
    const hw1 = new HiddenWall({ x: 30 * 32 + 16, y: 20 * 32 + 16 }, 'hidden-castle-01', 4);
    hw1.lootDrop = { itemId: 'knight-ring', quantity: 1 };
    engine.addEntity(hw1);

    const hw2 = new HiddenWall({ x: 50 * 32 + 16, y: 30 * 32 + 16 }, 'hidden-castle-02', 4);
    hw2.lootDrop = { itemId: 'divine-blessing', quantity: 1 };
    engine.addEntity(hw2);

    // ── NPC召唤符（人形态下可见） ──
    engine.addEntity(new SummonSign(
      { x: 60 * 32 + 16, y: 42 * 32 + 16 },
      'summon-05', 'demon', 'twin-princes'
    ));

    // ── 最终 Boss: 双王子 ──
    const boss = new Boss(
      { x: 64 * 32 + 16, y: 44 * 32 + 16 },
      twinPrinces,
      'twin-princes',
      [
        { x: 61 * 32 + 16, y: 44 * 32 + 16 },
        { x: 67 * 32 + 16, y: 44 * 32 + 16 },
      ]
    );
    engine.addEntity(boss);

    // ── 通关传送门（Boss击杀后激活 → 返回Hub） ──
    const portal = new Portal(
      { x: 65 * 32 + 16, y: 47 * 32 + 16 },
      'level-hub',
      { x: 15 * 32 + 16, y: 15 * 32 + 16 }
    );
    const origBossDie = boss.die.bind(boss);
    boss.die = function () {
      origBossDie();
      portal.activate();
      engine.screenHints.show('🔥 传火已成，传送门已开启 — 返回传火祭祀场', '#ffcc44');
    };
    engine.addEntity(portal);
  }

  /** 生成城堡地图数据 (70×50) */
  private generateCastleMap(): number[][] {
    const W = 1, F = 0, S = 2, B = 4;
    const cols = 70, rows = 50;
    const map: number[][] = [];

    // 初始化全墙
    for (let r = 0; r < rows; r++) {
      map.push(new Array(cols).fill(W));
    }

    // 挖出房间和走廊
    const carve = (x1: number, y1: number, x2: number, y2: number, tile = F) => {
      for (let r = y1; r <= y2; r++) {
        for (let c = x1; c <= x2; c++) {
          if (r >= 0 && r < rows && c >= 0 && c < cols) {
            map[r][c] = tile;
          }
        }
      }
    };

    // 入口大厅 (3,3)-(16,9)
    carve(3, 3, 16, 9);
    // 走廊 (14,6)-(24,12)
    carve(14, 6, 24, 12);
    // 中庭 (25,13)-(35,20)
    carve(25, 13, 35, 20);
    // 走廊 (33,17)-(44,24)
    carve(33, 17, 44, 24);
    // 上层走廊 (44,23)-(54,30)
    carve(44, 23, 54, 30);
    // 连接走廊 (52,28)-(62,38)
    carve(52, 28, 62, 38);
    // Boss房间 (58,38)-(68,48)
    carve(58, 38, 68, 48);
    // Boss房间地板
    carve(60, 42, 67, 47, S);

    // 侧通道 (7,9)-(12,15)
    carve(7, 9, 12, 15);
    // 侧通道连接 (12,12)-(25,15)
    carve(12, 12, 25, 15);

    // 木地板区域
    carve(3, 3, 8, 5, B);
    carve(55, 35, 60, 38, B);

    return map;
  }
}
