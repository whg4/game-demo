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

export class Level03 extends Level {
  constructor() {
    super('level-03', '幽邃教堂');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, P = 3, B = 4, C = 5; // C=柱子/装饰
    // 60列 × 40行 — 教堂建筑
    const mapData: number[][] = [
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,C,F,F,C,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,C,F,F,C,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,C,F,F,C,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,F,F,W,W,W,W,W,W,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,F,F,W,W,W,W,W,W,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,F,F,W,W,W,W,W,W,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,S,S,S,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,S,S,S,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,C,F,F,C,F,F,C,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,C,F,F,C,F,F,C,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,C,F,F,C,F,F,C,F,F,S,S,S,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,S,S,S,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,C,F,F,C,F,F,C,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,C,F,F,C,F,F,C,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,B,B,B,B,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,B,B,B,B,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
    ];

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3, 5]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 5 * 32 + 16, y: 5 * 32 + 16 };
    this.ambientLight = 0.2; // 更暗的教堂氛围

    // ── 篝火 ──
    const bonfire1 = new Bonfire({ x: 7 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-04', '教堂入口篝火');
    bonfire1.isActivated = true;
    engine.addEntity(bonfire1);

    const bonfire2 = new Bonfire({ x: 30 * 32 + 16, y: 20 * 32 + 16 }, 'bonfire-05', '教堂祭坛篝火');
    bonfire2.isActivated = true;
    engine.addEntity(bonfire2);

    // ── NPC: 教堂圣职者 ──
    engine.addEntity(new NPC(
      { x: 5 * 32 + 16, y: 7 * 32 + 16 },
      'cleric',
      '教堂圣职者',
      'bonfire-keeper' // 复用对话
    ));

    // ── 敌人数据 ──
    const hollow = (enemiesData as any[]).find((e: any) => e.id === 'hollow') as EnemyData;
    const priest = (enemiesData as any[]).find((e: any) => e.id === 'cathedral-priest') as EnemyData;
    const skeleton = (enemiesData as any[]).find((e: any) => e.id === 'skeleton') as EnemyData;
    const blackKnight = (enemiesData as any[]).find((e: any) => e.id === 'black-knight') as EnemyData;
    const gargoyle = (enemiesData as any[]).find((e: any) => e.id === 'gargoyle') as EnemyData;
    const bossData = (enemiesData as any[]).find((e: any) => e.id === 'cathedral-guardian') as EnemyData;

    // ── 教堂前厅 ──
    engine.addEntity(new Enemy({ x: 12 * 32 + 16, y: 5 * 32 + 16 }, hollow, [
      { x: 11 * 32 + 16, y: 5 * 32 + 16 },
      { x: 14 * 32 + 16, y: 5 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 14 * 32 + 16, y: 7 * 32 + 16 }, priest, [
      { x: 13 * 32 + 16, y: 7 * 32 + 16 },
      { x: 15 * 32 + 16, y: 7 * 32 + 16 },
    ]));

    // ── 侧廊 ──
    engine.addEntity(new Enemy({ x: 18 * 32 + 16, y: 9 * 32 + 16 }, skeleton, [
      { x: 17 * 32 + 16, y: 9 * 32 + 16 },
      { x: 20 * 32 + 16, y: 9 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 20 * 32 + 16, y: 11 * 32 + 16 }, priest, [
      { x: 19 * 32 + 16, y: 11 * 32 + 16 },
      { x: 22 * 32 + 16, y: 11 * 32 + 16 },
    ]));

    // 陷阱: 侧廊尖刺
    engine.traps.push(new Trap({
      type: 'spike',
      position: { x: 19 * 32 + 16, y: 10 * 32 + 16 },
      triggerArea: { x: 18 * 32, y: 9.5 * 32, width: 3 * 32, height: 2 * 32 },
      damage: 70,
      cooldown: 3000,
      warningTime: 500,
    }));

    // ── 教堂中殿（大量敌人） ──
    engine.addEntity(new Enemy({ x: 25 * 32 + 16, y: 13 * 32 + 16 }, hollow, [
      { x: 24 * 32 + 16, y: 13 * 32 + 16 },
      { x: 27 * 32 + 16, y: 13 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 26 * 32 + 16, y: 14 * 32 + 16 }, hollow, [
      { x: 25 * 32 + 16, y: 14 * 32 + 16 },
      { x: 28 * 32 + 16, y: 14 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 24 * 32 + 16, y: 15 * 32 + 16 }, priest, [
      { x: 23 * 32 + 16, y: 15 * 32 + 16 },
      { x: 26 * 32 + 16, y: 15 * 32 + 16 },
    ]));

    // 物品
    engine.addEntity(new ItemDrop({ x: 25 * 32 + 16, y: 16 * 32 + 16 }, 'titanite-shard', 3));
    engine.addEntity(new ItemDrop({ x: 26 * 32 + 16, y: 16 * 32 + 16 }, 'green-blossom', 2));
    // 戒指掉落: 钢铁庇护戒指
    engine.addEntity(new ItemDrop({ x: 24 * 32 + 16, y: 16 * 32 + 16 }, 'steel-protection-ring', 1));

    // ── 精英区：黑骑士守卫 ──
    engine.addEntity(new Enemy({ x: 30 * 32 + 16, y: 18 * 32 + 16 }, blackKnight, [
      { x: 28 * 32 + 16, y: 18 * 32 + 16 },
      { x: 32 * 32 + 16, y: 18 * 32 + 16 },
    ]));

    // 精英掉落
    engine.addEntity(new ItemDrop({ x: 30 * 32 + 16, y: 19 * 32 + 16 }, 'knight-chest', 1));

    // ── 隐藏区域：暗墙（3次攻击揭示，内含戒指） ──
    const hiddenWall = new HiddenWall({ x: 27 * 32 + 16, y: 15 * 32 + 16 }, 'hidden-cathedral-01', 3);
    hiddenWall.lootDrop = { itemId: 'knight-ring', quantity: 1 };
    engine.addEntity(hiddenWall);

    // ── 祭坛区 ──
    engine.addEntity(new Enemy({ x: 35 * 32 + 16, y: 22 * 32 + 16 }, priest, [
      { x: 34 * 32 + 16, y: 22 * 32 + 16 },
      { x: 37 * 32 + 16, y: 22 * 32 + 16 },
    ]));
    engine.addEntity(new Enemy({ x: 36 * 32 + 16, y: 24 * 32 + 16 }, skeleton, [
      { x: 35 * 32 + 16, y: 24 * 32 + 16 },
      { x: 38 * 32 + 16, y: 24 * 32 + 16 },
    ]));

    // 陷阱: 祭坛箭矢
    engine.traps.push(new Trap({
      type: 'arrow',
      position: { x: 33 * 32, y: 23 * 32 + 16 },
      triggerArea: { x: 32 * 32, y: 22 * 32, width: 3 * 32, height: 3 * 32 },
      damage: 50,
      cooldown: 3500,
      warningTime: 300,
    }));

    // ── 精英区：石像鬼 ──
    engine.addEntity(new Enemy({ x: 40 * 32 + 16, y: 25 * 32 + 16 }, gargoyle, [
      { x: 38 * 32 + 16, y: 25 * 32 + 16 },
      { x: 42 * 32 + 16, y: 25 * 32 + 16 },
    ]));

    // ── Boss房间前 ──
    engine.addEntity(new Enemy({ x: 45 * 32 + 16, y: 30 * 32 + 16 }, hollow, [
      { x: 44 * 32 + 16, y: 30 * 32 + 16 },
      { x: 47 * 32 + 16, y: 30 * 32 + 16 },
    ]));

    // ── 捷径：拉杆开门 ──
    engine.addEntity(new Gate({ x: 30 * 32 + 16, y: 18 * 32 + 16 }, 'gate-03'));
    engine.addEntity(new Lever({ x: 48 * 32 + 16, y: 30 * 32 + 16 }, 'lever-03', 'gate-03'));

    // ── NPC召唤符（人形态下可见） ──
    engine.addEntity(new SummonSign(
      { x: 48 * 32 + 16, y: 32 * 32 + 16 },
      'summon-03', 'black-knight', 'cathedral-guardian'
    ));

    // 物品
    engine.addEntity(new ItemDrop({ x: 44 * 32 + 16, y: 31 * 32 + 16 }, 'soul-of-a-brave-warrior', 3));
    engine.addEntity(new ItemDrop({ x: 45 * 32 + 16, y: 31 * 32 + 16 }, 'divine-blessing', 1));
    engine.addEntity(new ItemDrop({ x: 46 * 32 + 16, y: 31 * 32 + 16 }, 'leather-helmet', 1));

    // ── Boss: 教堂守卫者 ──
    const boss = new Boss(
      { x: 50 * 32 + 16, y: 34 * 32 + 16 },
      bossData,
      'cathedral-guardian',
      [
        { x: 47 * 32 + 16, y: 34 * 32 + 16 },
        { x: 53 * 32 + 16, y: 34 * 32 + 16 },
      ]
    );
    engine.addEntity(boss);

    // ── 传送门（Boss击杀后激活） ──
    const portal = new Portal(
      { x: 52 * 32 + 16, y: 36 * 32 + 16 },
      'level-04',
      { x: 4 * 32 + 16, y: 4 * 32 + 16 }
    );
    const origBossDie = boss.die.bind(boss);
    boss.die = function () {
      origBossDie();
      portal.activate();
      engine.screenHints.show('传送门已开启，通往卡萨斯地下墓地', '#ffcc44');
    };
    engine.addEntity(portal);
  }
}
