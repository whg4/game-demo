import { Level } from './level';
import { Tilemap } from './tilemap';
import { Enemy } from '../entities/enemy';
import { Bonfire } from '../entities/bonfire';
import { NPC } from '../entities/npc';
import { Boss } from '../entities/boss';
import { ItemDrop } from '../entities/item-drop';
import { Trap } from '../entities/trap';
import { Portal } from '../entities/portal';
import { Lever, Gate } from '../entities/lever';
import { HiddenWall } from '../entities/hidden-wall';
import { SummonSign } from '../entities/summon';
import type { GameEngine } from '../core/engine';
import type { EnemyData } from '../types';
import enemiesData from '../data/enemies.json';

export class Level02 extends Level {
  constructor() {
    super('level-02', '不死聚落');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, P = 3, B = 4;
    // 50列 × 35行 — 更大的地图
    const mapData: number[][] = [
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,B,B,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,B,B,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
    ];

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 4 * 32 + 16, y: 4 * 32 + 16 };

    // ── 篝火 ──
    const bonfire1 = new Bonfire({ x: 8 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-02', '聚落入口篝火');
    bonfire1.isActivated = true;
    engine.addEntity(bonfire1);

    const bonfire2 = new Bonfire({ x: 30 * 32 + 16, y: 18 * 32 + 16 }, 'bonfire-03', '聚落深处篝火');
    bonfire2.isActivated = true;
    engine.addEntity(bonfire2);

    // ── NPC ──
    engine.addEntity(new NPC(
      { x: 6 * 32 + 16, y: 6 * 32 + 16 },
      'merchant',
      '游荡商人',
      'merchant-dialog'
    ));

    // ── 敌人数据 ──
    const soldier = (enemiesData as any[]).find((e: any) => e.id === 'undead-soldier') as EnemyData;
    const hollow = (enemiesData as any[]).find((e: any) => e.id === 'hollow') as EnemyData;
    const mangrub = (enemiesData as any[]).find((e: any) => e.id === 'mangrub') as EnemyData;
    const rat = (enemiesData as any[]).find((e: any) => e.id === 'giant-rat') as EnemyData;
    const gargoyle = (enemiesData as any[]).find((e: any) => e.id === 'gargoyle') as EnemyData;
    const bossData = (enemiesData as any[]).find((e: any) => e.id === 'crystal-sage') as EnemyData;

    // ── 聚落入口区 ──
    engine.addEntity(new Enemy({ x: 12 * 32 + 16, y: 6 * 32 + 16 }, hollow, [
      { x: 11 * 32 + 16, y: 6 * 32 + 16 },
      { x: 14 * 32 + 16, y: 6 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 14 * 32 + 16, y: 8 * 32 + 16 }, soldier, [
      { x: 13 * 32 + 16, y: 8 * 32 + 16 },
      { x: 15 * 32 + 16, y: 8 * 32 + 16 },
    ]));

    // ── 中段走廊 ──
    engine.addEntity(new Enemy({ x: 18 * 32 + 16, y: 9 * 32 + 16 }, mangrub, [
      { x: 17 * 32 + 16, y: 9 * 32 + 16 },
      { x: 20 * 32 + 16, y: 9 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 19 * 32 + 16, y: 11 * 32 + 16 }, hollow, [
      { x: 18 * 32 + 16, y: 11 * 32 + 16 },
      { x: 21 * 32 + 16, y: 11 * 32 + 16 },
    ]));

    // 陷阱
    engine.traps.push(new Trap({
      type: 'spike',
      position: { x: 20 * 32 + 16, y: 10 * 32 + 16 },
      triggerArea: { x: 19 * 32, y: 9.5 * 32, width: 3 * 32, height: 2 * 32 },
      damage: 60,
      cooldown: 3000,
      warningTime: 500,
    }));
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 14 * 32, y: 13 * 32 + 16 },
      triggerArea: { x: 14 * 32, y: 12 * 32, width: 2 * 32, height: 3 * 32 },
      damage: 40,
      cooldown: 3500,
      warningTime: 300,
    }));

    // ── 下水道区（老鼠） ──
    engine.addEntity(new Enemy({ x: 15 * 32 + 16, y: 14 * 32 + 16 }, rat, [
      { x: 14 * 32 + 16, y: 14 * 32 + 16 },
      { x: 16 * 32 + 16, y: 14 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 16 * 32 + 16, y: 15 * 32 + 16 }, rat, [
      { x: 15 * 32 + 16, y: 15 * 32 + 16 },
      { x: 17 * 32 + 16, y: 15 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 15 * 32 + 16, y: 16 * 32 + 16 }, 'antidote', 3));
    engine.addEntity(new ItemDrop({ x: 16 * 32 + 16, y: 16 * 32 + 16 }, 'green-blossom', 2));
    // 戒指掉落: 绿花戒指
    engine.addEntity(new ItemDrop({ x: 14 * 32 + 16, y: 16 * 32 + 16 }, 'chloranthy-ring', 1));

    // ── 精英区 ──
    engine.addEntity(new Enemy({ x: 22 * 32 + 16, y: 17 * 32 + 16 }, gargoyle, [
      { x: 20 * 32 + 16, y: 17 * 32 + 16 },
      { x: 24 * 32 + 16, y: 17 * 32 + 16 },
    ]));

    // 精英掉落
    engine.addEntity(new ItemDrop({ x: 22 * 32 + 16, y: 18 * 32 + 16 }, 'broad-sword', 1));

    // ── 深处区域 ──
    engine.addEntity(new Enemy({ x: 33 * 32 + 16, y: 19 * 32 + 16 }, hollow, [
      { x: 32 * 32 + 16, y: 19 * 32 + 16 },
      { x: 35 * 32 + 16, y: 19 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 35 * 32 + 16, y: 20 * 32 + 16 }, soldier, [
      { x: 34 * 32 + 16, y: 20 * 32 + 16 },
      { x: 37 * 32 + 16, y: 20 * 32 + 16 },
    ]));

    // 陷阱
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 30 * 32, y: 20 * 32 + 16 },
      triggerArea: { x: 29 * 32, y: 19 * 32, width: 3 * 32, height: 3 * 32 },
      damage: 45,
      cooldown: 3000,
      warningTime: 250,
    }));

    // ── Boss房间前 ──
    engine.addEntity(new Enemy({ x: 42 * 32 + 16, y: 25 * 32 + 16 }, soldier, [
      { x: 40 * 32 + 16, y: 25 * 32 + 16 },
      { x: 44 * 32 + 16, y: 25 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 40 * 32 + 16, y: 26 * 32 + 16 }, 'soul-of-a-brave-warrior', 2));
    engine.addEntity(new ItemDrop({ x: 41 * 32 + 16, y: 26 * 32 + 16 }, 'divine-blessing', 1));

    // ── 捷径：拉杆开门 ──
    engine.addEntity(new Gate({ x: 35 * 32 + 16, y: 20 * 32 + 16 }, 'gate-02'));
    engine.addEntity(new Lever({ x: 43 * 32 + 16, y: 27 * 32 + 16 }, 'lever-02', 'gate-02'));

    // ── 隐藏墙（攻击破坏，掉落绿花草） ──
    const hw = new HiddenWall({ x: 38 * 32 + 16, y: 22 * 32 + 16 }, 'hidden-02-01', 3);
    hw.lootDrop = { itemId: 'green-blossom', quantity: 2 };
    engine.addEntity(hw);

    // ── NPC召唤符（人形态下可见） ──
    engine.addEntity(new SummonSign(
      { x: 43 * 32 + 16, y: 28 * 32 + 16 },
      'summon-02', 'black-knight', 'crystal-sage'
    ));

    // ── Boss: 结晶老者 ──
    const boss = new Boss(
      { x: 47 * 32 + 16, y: 29 * 32 + 16 },
      bossData,
      'crystal-sage',
      [
        { x: 44 * 32 + 16, y: 29 * 32 + 16 },
        { x: 48 * 32 + 16, y: 29 * 32 + 16 },
      ]
    );
    engine.addEntity(boss);

    // ── 传送门（Boss击杀后激活） ──
    const portal = new Portal(
      { x: 48 * 32 + 16, y: 30 * 32 + 16 },
      'level-03',
      { x: 5 * 32 + 16, y: 5 * 32 + 16 }
    );
    const origBossDie = boss.die.bind(boss);
    boss.die = function () {
      origBossDie();
      portal.activate();
      engine.screenHints.show('传送门已开启，通往幽邃教堂', '#ffcc44');
    };
    engine.addEntity(portal);
  }
}
