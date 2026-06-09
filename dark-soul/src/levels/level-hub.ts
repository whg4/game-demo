import { Level } from './level';
import { Tilemap } from './tilemap';
import { Bonfire } from '../entities/bonfire';
import { NPC } from '../entities/npc';
import { ItemDrop } from '../entities/item-drop';
import { Portal } from '../entities/portal';
import type { GameEngine } from '../core/engine';

export class LevelHub extends Level {
  constructor() {
    super('level-hub', '传火祭祀场');
  }

  async load(engine: GameEngine): Promise<void> {
    const W = 1, F = 0, S = 2, B = 4;
    // 30列 × 30行 — 安全的Hub区域
    const mapData: number[][] = [
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,B,B,S,F,F,F,F,F,F,F,F,F,F,F,S,B,B,S,S,F,F,F,F,F,W],
      [W,F,F,S,S,S,S,S,F,F,F,F,F,F,F,F,F,F,F,S,S,S,S,S,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,F,W],
      [W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W],
    ];

    this.tilemap = Tilemap.fromArray(mapData, 32, 32, [1, 3]);

    engine.camera.setBounds({
      x: 0, y: 0,
      width: this.tilemap.width,
      height: this.tilemap.height,
    });

    this.spawnPoint = { x: 15 * 32 + 16, y: 15 * 32 + 16 };
    this.ambientLight = 0.5; // Hub 比较明亮

    // ── 中央篝火 ──
    const bonfire = new Bonfire({ x: 15 * 32 + 16, y: 14 * 32 + 16 }, 'bonfire-hub', '传火祭祀场篝火');
    bonfire.isActivated = true;
    engine.addEntity(bonfire);

    // ── NPC: 防火女 ──
    engine.addEntity(new NPC(
      { x: 14 * 32 + 16, y: 13 * 32 + 16 },
      'firekeeper-hub',
      '防火女',
      'bonfire-keeper'
    ));

    // ── NPC: 铁匠 ──
    engine.addEntity(new NPC(
      { x: 16 * 32 + 16, y: 13 * 32 + 16 },
      'blacksmith',
      '铁匠安德烈',
      'merchant-dialog'
    ));

    // ── NPC: 商人 ──
    engine.addEntity(new NPC(
      { x: 14 * 32 + 16, y: 16 * 32 + 16 },
      'merchant-hub',
      '游荡商人',
      'merchant-dialog'
    ));

    // ── NPC: 信使 ──
    engine.addEntity(new NPC(
      { x: 16 * 32 + 16, y: 16 * 32 + 16 },
      'messenger',
      '巡礼蝶',
      'bonfire-keeper'
    ));

    // ── 初始物品 ──
    engine.addEntity(new ItemDrop({ x: 13 * 32 + 16, y: 15 * 32 + 16 }, 'estus-flask', 1));
    engine.addEntity(new ItemDrop({ x: 17 * 32 + 16, y: 15 * 32 + 16 }, 'titanite-shard', 5));
    engine.addEntity(new ItemDrop({ x: 15 * 32 + 16, y: 17 * 32 + 16 }, 'green-blossom', 3));

    // ── 建筑装饰（角落篝火代表其他区域入口） ──
    const bonfireLeft = new Bonfire({ x: 5 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-left', '通往墓穴');
    bonfireLeft.isActivated = true;
    engine.addEntity(bonfireLeft);

    const bonfireRight = new Bonfire({ x: 24 * 32 + 16, y: 5 * 32 + 16 }, 'bonfire-right', '通往聚落');
    bonfireRight.isActivated = true;
    engine.addEntity(bonfireRight);

    const bonfireBottomLeft = new Bonfire({ x: 5 * 32 + 16, y: 24 * 32 + 16 }, 'bonfire-bottom-left', '通往教堂');
    bonfireBottomLeft.isActivated = true;
    engine.addEntity(bonfireBottomLeft);

    const bonfireBottomRight = new Bonfire({ x: 24 * 32 + 16, y: 24 * 32 + 16 }, 'bonfire-bottom-right', '通往墓地');
    bonfireBottomRight.isActivated = true;
    engine.addEntity(bonfireBottomRight);

    // ── 传送门：连接到各关卡 ──
    const portalToLevel01 = new Portal(
      { x: 6 * 32 + 16, y: 5 * 32 + 16 },
      'level-01',
      { x: 14 * 32 + 16, y: 6 * 32 + 16 }
    );
    portalToLevel01.activate();
    engine.addEntity(portalToLevel01);

    const portalToLevel02 = new Portal(
      { x: 23 * 32 + 16, y: 5 * 32 + 16 },
      'level-02',
      { x: 8 * 32 + 16, y: 5 * 32 + 16 }
    );
    portalToLevel02.activate();
    engine.addEntity(portalToLevel02);

    const portalToLevel03 = new Portal(
      { x: 6 * 32 + 16, y: 24 * 32 + 16 },
      'level-03',
      { x: 7 * 32 + 16, y: 5 * 32 + 16 }
    );
    portalToLevel03.activate();
    engine.addEntity(portalToLevel03);

    const portalToLevel04 = new Portal(
      { x: 23 * 32 + 16, y: 24 * 32 + 16 },
      'level-04',
      { x: 4 * 32 + 16, y: 4 * 32 + 16 }
    );
    portalToLevel04.activate();
    engine.addEntity(portalToLevel04);
  }
}
