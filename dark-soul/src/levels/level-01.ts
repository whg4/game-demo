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
import { SummonSign } from '../entities/summon';
import { HiddenWall } from '../entities/hidden-wall';
import type { GameEngine } from '../core/engine';
import type { EnemyData } from '../types';
import enemiesData from '../data/enemies.json';

export class Level01 extends Level {
  constructor() {
    super('level-01', '火焰链接之墓穴');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, P = 3, B = 4;
    const mapData: number[][] = [
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,S,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,S,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,B,B,B,B,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,B,B,B,B,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
    ];

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 3 * 32 + 16, y: 3 * 32 + 16 };

    // ── 篝火 ──
    const bonfire = new Bonfire({ x: 14 * 32 + 16, y: 6 * 32 + 16 }, 'bonfire-01', '灰烬墓穴篝火');
    bonfire.isActivated = true;
    engine.addEntity(bonfire);

    // ── NPC: 防火女 ──
    const firekeeper = new NPC(
      { x: 12 * 32 + 16, y: 6 * 32 + 16 },
      'firekeeper',
      '防火女',
      'bonfire-keeper'
    );
    engine.addEntity(firekeeper);

    // ── 敌人数据 ──
    const soldier = (enemiesData as any[]).find((e: any) => e.id === 'undead-soldier') as EnemyData;
    const skeleton = (enemiesData as any[]).find((e: any) => e.id === 'skeleton') as EnemyData;
    const bossData = (enemiesData as any[]).find((e: any) => e.id === 'ash-judge') as EnemyData;

    // ── 房间1: 起始大厅 ──
    engine.addEntity(new Enemy({ x: 10 * 32 + 16, y: 5 * 32 + 16 }, soldier, [
      { x: 9 * 32 + 16, y: 5 * 32 + 16 },
      { x: 12 * 32 + 16, y: 5 * 32 + 16 },
    ]));

    // ── 房间2: 地下通道 ──
    engine.addEntity(new Enemy({ x: 19 * 32 + 16, y: 10 * 32 + 16 }, soldier, [
      { x: 17 * 32 + 16, y: 10 * 32 + 16 },
      { x: 22 * 32 + 16, y: 10 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 20 * 32 + 16, y: 12 * 32 + 16 }, skeleton, [
      { x: 18 * 32 + 16, y: 12 * 32 + 16 },
      { x: 21 * 32 + 16, y: 12 * 32 + 16 },
    ]));

    // 陷阱: 地下通道尖刺
    engine.traps.push(new Trap({
      type: 'spike',
      position: { x: 19 * 32 + 16, y: 11 * 32 + 16 },
      triggerArea: { x: 18 * 32, y: 10.5 * 32, width: 3 * 32, height: 2 * 32 },
      damage: 50,
      cooldown: 3000,
      warningTime: 500,
    }));
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 17 * 32, y: 11 * 32 + 16 },
      triggerArea: { x: 17.5 * 32, y: 10 * 32, width: 1 * 32, height: 3 * 32 },
      damage: 30,
      cooldown: 4000,
      warningTime: 300,
    }));

    // ── 房间3: 宝箱房伏兵 ──
    engine.addEntity(new Enemy({ x: 29 * 32 + 16, y: 13 * 32 + 16 }, skeleton, [
      { x: 28 * 32 + 16, y: 13 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 31 * 32 + 16, y: 14 * 32 + 16 }, skeleton, [
      { x: 31 * 32 + 16, y: 14 * 32 + 16 },
    ]));

    // 物品掉落: 宝箱房
    engine.addEntity(new ItemDrop({ x: 30 * 32 + 16, y: 13 * 32 + 16 }, 'titanite-shard', 3));
    engine.addEntity(new ItemDrop({ x: 30 * 32 + 16, y: 14 * 32 + 16 }, 'green-blossom', 2));
    // 戒指掉落: 生命戒指
    engine.addEntity(new ItemDrop({ x: 28 * 32 + 16, y: 13 * 32 + 16 }, 'life-ring', 1));

    // ── 隐藏墙（攻击破坏，掉落楔形石碎片） ──
    const hw = new HiddenWall({ x: 28 * 32 + 16, y: 14 * 32 + 16 }, 'hidden-01-01', 3);
    hw.lootDrop = { itemId: 'titanite-shard', quantity: 3 };
    engine.addEntity(hw);

    // ── Boss房间前哨兵 ──
    engine.addEntity(new Enemy({ x: 33 * 32 + 16, y: 17 * 32 + 16 }, soldier, [
      { x: 32 * 32 + 16, y: 17 * 32 + 16 },
      { x: 35 * 32 + 16, y: 17 * 32 + 16 },
    ]));

    // ── 召唤符（人形态下可见，可召唤NPC协战） ──
    engine.addEntity(new SummonSign(
      { x: 34 * 32 + 16, y: 20 * 32 + 16 },
      'summon-01',
      'black-knight',
      'ash-judge'
    ));

    // ── Boss: 灰烬审判者 ──
    const boss = new Boss(
      { x: 37 * 32 + 16, y: 23 * 32 + 16 },
      bossData,
      'ash-judge',
      [
        { x: 34 * 32 + 16, y: 23 * 32 + 16 },
        { x: 39 * 32 + 16, y: 23 * 32 + 16 },
      ]
    );
    engine.addEntity(boss);

    // ── Boss房间物品 ──
    engine.addEntity(new ItemDrop({ x: 36 * 32 + 16, y: 25 * 32 + 16 }, 'estus-flask', 1));

    // ── 捷径：拉杆开门 ──
    // 拉杆在Boss房附近，门在篝火到Boss的路径上
    engine.addEntity(new Gate({ x: 20 * 32 + 16, y: 10 * 32 + 16 }, 'gate-01'));
    engine.addEntity(new Lever({ x: 35 * 32 + 16, y: 19 * 32 + 16 }, 'lever-01', 'gate-01'));

    // ── 传送门（Boss击杀后激活） ──
    const portal = new Portal(
      { x: 38 * 32 + 16, y: 25 * 32 + 16 },
      'level-02',
      { x: 4 * 32 + 16, y: 4 * 32 + 16 }
    );
    // Boss死亡时激活传送门
    const origBossDie = boss.die.bind(boss);
    boss.die = function () {
      origBossDie();
      portal.activate();
      engine.screenHints.show('传送门已开启，通往不死聚落', '#ffcc44');
    };
    engine.addEntity(portal);
  }
}
