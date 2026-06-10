import { Level } from './level';
import { Tilemap } from './tilemap';
import { Enemy } from '../entities/enemy';
import { Bonfire } from '../entities/bonfire';
import { Boss } from '../entities/boss';
import { ItemDrop } from '../entities/item-drop';
import { Trap } from '../entities/trap';
import { NPC } from '../entities/npc';
import { Portal } from '../entities/portal';
import { HiddenWall } from '../entities/hidden-wall';
import { Lever, Gate } from '../entities/lever';
import { SummonSign } from '../entities/summon';
import type { GameEngine } from '../core/engine';
import type { EnemyData } from '../types';
import enemiesData from '../data/enemies.json';

export class Level04 extends Level {
  constructor() {
    super('level-04', '卡萨斯地下墓地');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, P = 3, B = 4;
    // 55列 × 35行 — 骨骸迷宫
    const mapData: number[][] = [
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,B,B,B,B,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,B,B,B,B,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
    ];

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 3 * 32 + 16, y: 3 * 32 + 16 };
    this.ambientLight = 0.15; // 非常暗的墓穴

    // ── 篝火 ──
    const bonfire1 = new Bonfire({ x: 5 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-06', '墓穴入口篝火');
    bonfire1.isActivated = true;
    engine.addEntity(bonfire1);

    const bonfire2 = new Bonfire({ x: 20 * 32 + 16, y: 15 * 32 + 16 }, 'bonfire-07', '墓穴深处篝火');
    bonfire2.isActivated = true;
    engine.addEntity(bonfire2);

    // ── NPC: 墓穴向导 ──
    engine.addEntity(new NPC(
      { x: 4 * 32 + 16, y: 7 * 32 + 16 },
      'grave-keeper',
      '墓穴守墓人',
      'bonfire-keeper'
    ));

    // ── 敌人数据 ──
    const skeleton = (enemiesData as any[]).find((e: any) => e.id === 'skeleton') as EnemyData;
    const hollow = (enemiesData as any[]).find((e: any) => e.id === 'hollow') as EnemyData;
    const skeletonLord = (enemiesData as any[]).find((e: any) => e.id === 'skeleton-lord') as EnemyData;

    // ── 入口区：骷髅巡逻 ──
    engine.addEntity(new Enemy({ x: 8 * 32 + 16, y: 6 * 32 + 16 }, skeleton, [
      { x: 7 * 32 + 16, y: 6 * 32 + 16 },
      { x: 10 * 32 + 16, y: 6 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 10 * 32 + 16, y: 8 * 32 + 16 }, skeleton, [
      { x: 9 * 32 + 16, y: 8 * 32 + 16 },
      { x: 11 * 32 + 16, y: 8 * 32 + 16 },
    ]));

    // ── 骨廊（陷阱密布） ──
    engine.addEntity(new Enemy({ x: 13 * 32 + 16, y: 9 * 32 + 16 }, skeleton, [
      { x: 12 * 32 + 16, y: 9 * 32 + 16 },
      { x: 14 * 32 + 16, y: 9 * 32 + 16 },
    ]));

    // 陷阱: 骨廊尖刺
    engine.traps.push(new Trap({
      type: 'spike',
      position: { x: 14 * 32 + 16, y: 10 * 32 + 16 },
      triggerArea: { x: 13 * 32, y: 9.5 * 32, width: 3 * 32, height: 2 * 32 },
      damage: 80,
      cooldown: 2500,
      warningTime: 400,
    }));
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 11 * 32, y: 11 * 32 + 16 },
      triggerArea: { x: 11 * 32, y: 10 * 32, width: 2 * 32, height: 3 * 32 },
      damage: 60,
      cooldown: 3000,
      warningTime: 250,
    }));

    // ── 中段：骷髅群 ──
    engine.addEntity(new Enemy({ x: 16 * 32 + 16, y: 12 * 32 + 16 }, skeleton, [
      { x: 15 * 32 + 16, y: 12 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 17 * 32 + 16, y: 12 * 32 + 16 }, skeleton, [
      { x: 17 * 32 + 16, y: 12 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 18 * 32 + 16, y: 13 * 32 + 16 }, skeleton, [
      { x: 17 * 32 + 16, y: 13 * 32 + 16 },
      { x: 19 * 32 + 16, y: 13 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 17 * 32 + 16, y: 14 * 32 + 16 }, 'bone-shard', 5));
    engine.addEntity(new ItemDrop({ x: 18 * 32 + 16, y: 14 * 32 + 16 }, 'antidote', 3));
    // 戒指掉落: 哈维尔戒指
    engine.addEntity(new ItemDrop({ x: 16 * 32 + 16, y: 14 * 32 + 16 }, 'havels-ring', 1));

    // ── 深处走廊 ──
    engine.addEntity(new Enemy({ x: 22 * 32 + 16, y: 17 * 32 + 16 }, hollow, [
      { x: 21 * 32 + 16, y: 17 * 32 + 16 },
      { x: 24 * 32 + 16, y: 17 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 24 * 32 + 16, y: 19 * 32 + 16 }, skeleton, [
      { x: 23 * 32 + 16, y: 19 * 32 + 16 },
      { x: 25 * 32 + 16, y: 19 * 32 + 16 },
    ]));

    // 陷阱: 深处箭矢
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 22 * 32, y: 18 * 32 + 16 },
      triggerArea: { x: 21 * 32, y: 17 * 32, width: 3 * 32, height: 3 * 32 },
      damage: 55,
      cooldown: 3000,
      warningTime: 300,
    }));

    // ── Boss房间前 ──
    engine.addEntity(new Enemy({ x: 28 * 32 + 16, y: 24 * 32 + 16 }, skeleton, [
      { x: 27 * 32 + 16, y: 24 * 32 + 16 },
      { x: 30 * 32 + 16, y: 24 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 30 * 32 + 16, y: 25 * 32 + 16 }, skeleton, [
      { x: 29 * 32 + 16, y: 25 * 32 + 16 },
      { x: 31 * 32 + 16, y: 25 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 29 * 32 + 16, y: 26 * 32 + 16 }, 'soul-of-a-brave-warrior', 3));
    engine.addEntity(new ItemDrop({ x: 30 * 32 + 16, y: 26 * 32 + 16 }, 'titanite-shard', 5));
    engine.addEntity(new ItemDrop({ x: 31 * 32 + 16, y: 26 * 32 + 16 }, 'knight-boots', 1));

    // ── 隐藏区域：暗墙（含珍贵戒指） ──
    const hiddenWall = new HiddenWall({ x: 26 * 32 + 16, y: 24 * 32 + 16 }, 'hidden-catacombs-01', 3);
    hiddenWall.lootDrop = { itemId: 'covetous-gold-ring', quantity: 1 };
    engine.addEntity(hiddenWall);

    // ── 捷径：拉杆开门 ──
    engine.addEntity(new Gate({ x: 18 * 32 + 16, y: 15 * 32 + 16 }, 'gate-04'));
    engine.addEntity(new Lever({ x: 30 * 32 + 16, y: 25 * 32 + 16 }, 'lever-04', 'gate-04'));

    // ── NPC召唤符（人形态下可见） ──
    engine.addEntity(new SummonSign(
      { x: 30 * 32 + 16, y: 27 * 32 + 16 },
      'summon-04', 'gargoyle', 'skeleton-lord'
    ));

    // ── Boss: 骷髅王 ──
    const boss = new Boss(
      { x: 33 * 32 + 16, y: 28 * 32 + 16 },
      skeletonLord,
      'skeleton-lord',
      [
        { x: 30 * 32 + 16, y: 28 * 32 + 16 },
        { x: 36 * 32 + 16, y: 28 * 32 + 16 },
      ]
    );
    engine.addEntity(boss);

    // ── 传送门（Boss击杀后激活） ──
    const portal = new Portal(
      { x: 35 * 32 + 16, y: 30 * 32 + 16 },
      'level-05',
      { x: 4 * 32 + 16, y: 4 * 32 + 16 }
    );
    const origBossDie = boss.die.bind(boss);
    boss.die = function () {
      origBossDie();
      portal.activate();
      engine.screenHints.show('传送门已开启，通往洛斯里克城堡', '#ffcc44');
    };
    engine.addEntity(portal);
  }
}
