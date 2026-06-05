# 🗡️ Dark Souls Web — 详细实施规范文档

> 基于 `DARK_SOULS_WEB_PLAN.md` 细化，覆盖每一阶段的具体类、接口、方法签名、文件顺序与验收标准。

---

## 0. 项目初始化与工程配置

### 0.1 初始化命令

```bash
npm create vite@latest dark-souls-web -- --template vanilla-ts
cd dark-souls-web
npm install
git init
```

### 0.2 `tsconfig.json`

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"]
}
```

### 0.3 `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
  assetsInclude: ['**/*.png', '**/*.jpg', '**/*.json'],
});
```

### 0.4 `index.html`（根目录）

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dark Souls Web</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
    #game-canvas { display: block; margin: 0 auto; cursor: none; }
  </style>
</head>
<body>
  <canvas id="game-canvas"></canvas>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

### 0.5 目录结构（完整）

```
dark-souls-web/
├── src/
│   ├── core/
│   │   ├── engine.ts
│   │   ├── renderer.ts
│   │   ├── input.ts
│   │   ├── audio.ts
│   │   ├── collision.ts
│   │   ├── camera.ts
│   │   └── asset-loader.ts
│   ├── entities/
│   │   ├── entity.ts
│   │   ├── player.ts
│   │   ├── enemy.ts
│   │   ├── boss.ts
│   │   ├── npc.ts
│   │   ├── projectile.ts
│   │   ├── bonfire.ts
│   │   └── item-drop.ts
│   ├── systems/
│   │   ├── combat.ts
│   │   ├── inventory.ts
│   │   ├── equipment.ts
│   │   ├── stats.ts
│   │   ├── ai.ts
│   │   ├── quest.ts
│   │   └── save.ts
│   ├── levels/
│   │   ├── level.ts
│   │   ├── tilemap.ts
│   │   ├── level-01.ts
│   │   └── level-02.ts
│   ├── ui/
│   │   ├── hud.ts
│   │   ├── menu.ts
│   │   ├── inventory-ui.ts
│   │   ├── dialog.ts
│   │   ├── bonfire-ui.ts
│   │   └── death-screen.ts
│   ├── data/
│   │   ├── weapons.json
│   │   ├── enemies.json
│   │   ├── items.json
│   │   ├── dialogs.json
│   │   └── levels.json
│   ├── effects/
│   │   ├── particle.ts
│   │   ├── screen-flash.ts
│   │   └── damage-number.ts
│   ├── utils/
│   │   ├── math.ts
│   │   ├── random.ts
│   │   └── helpers.ts
│   ├── types.ts
│   └── main.ts
├── assets/
│   ├── sprites/
│   │   ├── player/
│   │   ├── enemies/
│   │   └── effects/
│   ├── tilemaps/
│   │   ├── tiles.png
│   │   └── level-01.json
│   ├── audio/
│   │   ├── sfx/
│   │   └── music/
│   └── fonts/
│       └── dark-souls.woff2
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 1. 全局类型定义 `src/types.ts`

所有模块共享的基础类型，在任何实体/系统文件之前编写。

```typescript
// ── 基础数学 ──
export interface Vector2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ── 方向（8方向） ──
export type Direction =
  | 'up' | 'down' | 'left' | 'right'
  | 'up-left' | 'up-right' | 'down-left' | 'down-right';

// ── 实体状态机 ──
export type EntityState =
  | 'idle' | 'walking' | 'running'
  | 'attacking' | 'dodging' | 'blocking'
  | 'hurt' | 'dead' | 'casting';

// ── 敌人AI状态 ──
export type AIState = 'patrol' | 'alert' | 'combat' | 'retreat' | 'dead';

// ── Boss阶段 ──
export type BossPhase = 1 | 2 | 3;

// ── 武器类型 ──
export type WeaponType = 'dagger' | 'straight-sword' | 'greatsword' | 'spear' | 'staff';

// ── 护甲类型 ──
export type ArmorType = 'light' | 'medium' | 'heavy';

// ── 物品类型 ──
export type ItemType = 'consumable' | 'soul' | 'key' | 'material' | 'humanity';

// ── 伤害类型 ──
export type DamageType = 'physical' | 'magic' | 'fire' | 'lightning';

// ── 碰撞层 ──
export type CollisionLayer =
  | 'player'
  | 'enemy'
  | 'player-attack'
  | 'enemy-attack'
  | 'wall'
  | 'item'
  | 'trigger';

// ── 游戏状态 ──
export type GameState =
  | 'main-menu'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'bonfire-menu'
  | 'dialog'
  | 'death'
  | 'loading';

// ── 角色属性 ──
export interface PlayerStats {
  level: number;
  souls: number;
  heldSouls: number;          // 携带灵魂（死亡时丢失）
  // 六大属性
  vitality: number;           // 生命力 → HP上限
  endurance: number;          // 持久力 → 体力上限
  strength: number;           // 力气 → 物理伤害
  dexterity: number;          // 敏捷 → 攻击速度
  intelligence: number;       // 智力 → 魔法伤害
  faith: number;              // 信仰 → 奇迹伤害
  // 派生属性（由基础属性计算）
  maxHP: number;
  maxStamina: number;
  maxEquipLoad: number;
}

// ── 武器数据结构 ──
export interface WeaponData {
  id: string;
  name: string;
  type: WeaponType;
  damage: number;
  scaling: { str: number; dex: number; int: number; fth: number };
  weight: number;
  staminaCost: number;        // 每次攻击体力消耗
  attackSpeed: number;        // 攻击间隔(ms)
  range: number;              // 攻击范围(px)
  comboLength: number;        // 连击段数
  description: string;
}

// ── 防具数据结构 ──
export interface ArmorData {
  id: string;
  name: string;
  type: ArmorType;
  defense: number;
  weight: number;
  magicResist: number;
  fireResist: number;
  description: string;
}

// ── 物品数据结构 ──
export interface ItemData {
  id: string;
  name: string;
  type: ItemType;
  description: string;
  stackable: boolean;
  maxStack: number;
  effect?: {
    type: 'heal' | 'restore-stamina' | 'cure-poison' | 'gain-souls' | 'gain-humanity';
    value: number;
  };
}

// ── 背包物品实例 ──
export interface InventoryItem {
  itemId: string;
  quantity: number;
}

// ── 装备槽位 ──
export interface EquipmentSlots {
  weapon1: string | null;
  weapon2: string | null;
  helmet: string | null;
  chest: string | null;
  gloves: string | null;
  boots: string | null;
  ring1: string | null;
  ring2: string | null;
}

// ── 敌人配置数据 ──
export interface EnemyData {
  id: string;
  name: string;
  category: 'small' | 'elite' | 'boss';
  baseHP: number;
  damage: number;
  defense: number;
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackDelay: number;
  attackCooldown: number;
  soulsReward: number;
  drops: Array<{ itemId: string; chance: number }>;
}

// ── 对话数据 ──
export interface DialogLine {
  speaker: string;
  text: string;
  choices?: Array<{ text: string; nextId: string }>;
}

export interface DialogData {
  id: string;
  lines: DialogLine[];
  nextDialogId?: string;
}

// ── 存档数据 ──
export interface SaveData {
  version: string;
  timestamp: number;
  player: {
    stats: PlayerStats;
    equipment: EquipmentSlots;
    inventory: InventoryItem[];
    position: Vector2;
    currentLevel: string;
  };
  bonfires: string[];           // 已激活篝火ID列表
  defeatedEnemies: string[];    // 已击败敌人ID列表（用于一次性Boss）
  openedChests: string[];       // 已开启宝箱ID列表
  unlockedShortcuts: string[];  // 已开捷径ID列表
  bloodstain: {
    position: Vector2;
    souls: number;
    levelId: string;
  } | null;
}
```

---

## 2. 阶段一：基础框架（第 1–2 周）

### 2.1 工具函数 `src/utils/math.ts`

```typescript
// 向量运算
export function vec2(x: number, y: number): Vector2;
export function vec2Add(a: Vector2, b: Vector2): Vector2;
export function vec2Sub(a: Vector2, b: Vector2): Vector2;
export function vec2Scale(v: Vector2, s: number): Vector2;
export function vec2Length(v: Vector2): number;
export function vec2Normalize(v: Vector2): Vector2;
export function vec2Distance(a: Vector2, b: Vector2): number;
export function vec2Dot(a: Vector2, b: Vector2): number;
export function vec2Angle(v: Vector2): number;          // 返回弧度
export function vec2FromAngle(angle: number): Vector2;

// 矩形运算
export function rectContains(r: Rect, point: Vector2): boolean;
export function rectOverlaps(a: Rect, b: Rect): boolean;
export function rectCenter(r: Rect): Vector2;

// 通用数学
export function clamp(value: number, min: number, max: number): number;
export function lerp(a: number, b: number, t: number): number;
export function degToRad(deg: number): number;
export function radToDeg(rad: number): number;
export function directionToVector(dir: Direction): Vector2;
```

### 2.2 工具函数 `src/utils/random.ts`

```typescript
export function randomFloat(min: number, max: number): number;
export function randomInt(min: number, max: number): number;
export function randomChoice<T>(array: T[]): T;
export function weightedRandom<T>(items: T[], weights: number[]): T;
export function chance(probability: number): boolean;  // probability: 0~1
```

### 2.3 资源加载器 `src/core/asset-loader.ts`

```typescript
interface AssetManifest {
  sprites: Record<string, string>;   // name → path
  audio: Record<string, string>;
  fonts: Record<string, string>;
}

export class AssetLoader {
  private loaded: Map<string, HTMLImageElement | AudioBuffer | FontFace> = new Map();
  private total: number = 0;
  private loadedCount: number = 0;

  onProgress: ((loaded: number, total: number) => void) | null = null;

  async loadManifest(manifest: AssetManifest): Promise<void>;
  async loadImage(key: string, src: string): Promise<HTMLImageElement>;
  async loadAudio(key: string, src: string): Promise<AudioBuffer>;
  async loadFont(key: string, src: string): Promise<FontFace>;
  getImage(key: string): HTMLImageElement;
  getAudio(key: string): AudioBuffer;
  getProgress(): number;  // 0~1
}
```

**实现要点：**
- 使用 `Promise.all` 并行加载
- 图片使用 `new Image()` + `onload`/`onerror`
- 字体使用 `FontFace` API
- 提供加载进度回调，用于后续加载界面

### 2.4 输入系统 `src/core/input.ts`

```typescript
export class InputManager {
  // 当前帧按下的键（持续按住）
  private keysDown: Set<string> = new Set();
  // 本帧新按下的键（按下瞬间，下一帧清除）
  private keysPressed: Set<string> = new Set();
  // 本帧释放的键
  private keysReleased: Set<string> = new Set();

  // 鼠标状态
  private mousePosition: Vector2 = { x: 0, y: 0 };
  private mouseButtons: Set<number> = new Set();
  private mousePressed: Set<number> = new Set();

  constructor(canvas: HTMLCanvasElement);

  // 每帧末尾调用，清除 keysPressed / mousePressed
  lateUpdate(): void;

  // 查询接口
  isKeyDown(key: string): boolean;
  isKeyPressed(key: string): boolean;   // 仅按下那一帧为 true
  isKeyReleased(key: string): boolean;

  isMouseDown(button?: number): boolean;   // 默认左键(0)
  isMousePressed(button?: number): boolean;
  getMousePosition(): Vector2;
  getMouseWorldPosition(camera: Camera): Vector2;  // 屏幕坐标→世界坐标
}
```

**实现要点：**
- `keydown` → `keysDown.add(e.code)` + `keysPressed.add(e.code)`
- `keyup` → `keysDown.delete(e.code)` + `keysReleased.add(e.code)`
- `mousemove` → 更新 `mousePosition`（相对于 canvas 的坐标）
- `mousedown` / `mouseup` → 更新对应 Set
- `contextmenu` → `preventDefault()` 阻止右键菜单
- 每帧 `lateUpdate()` 清空 `keysPressed` 和 `mousePressed`

### 2.5 摄像机系统 `src/core/camera.ts`

```typescript
export class Camera {
  position: Vector2;        // 世界坐标（左上角）
  target: Vector2;          // 跟踪目标位置
  viewportWidth: number;
  viewportHeight: number;

  // 配置
  smoothing: number = 0.1;  // 平滑跟随系数 (0~1)
  deadZone: Vector2 = { x: 50, y: 50 };  // 死区，目标移动超过此距离摄像机才跟随

  // 边界限制
  bounds: Rect | null = null;  // 关卡边界

  constructor(viewportWidth: number, viewportHeight: number);

  follow(target: Vector2): void;
  update(deltaTime: number): void;
  setBounds(bounds: Rect): void;

  // 坐标转换
  worldToScreen(worldPos: Vector2): Vector2;
  screenToWorld(screenPos: Vector2): Vector2;

  // 震动效果（受击/Boss攻击时）
  shake(intensity: number, duration: number): void;
}
```

### 2.6 渲染器 `src/core/renderer.ts`

```typescript
export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement);

  // 清屏
  clear(color?: string): void;

  // 基础绘制
  drawRect(x: number, y: number, w: number, h: number, color: string): void;
  drawRectStroke(x: number, y: number, w: number, h: number, color: string, lineWidth?: number): void;
  drawCircle(x: number, y: number, radius: number, color: string): void;
  drawLine(x1: number, y1: number, x2: number, y2: number, color: string, lineWidth?: number): void;

  // 精灵绘制（支持精灵图裁剪）
  drawSprite(
    image: HTMLImageElement,
    srcRect: Rect,          // 精灵图中的裁剪区域
    destRect: Rect,         // 画布上的目标区域
    flipX?: boolean,        // 水平翻转（面朝左时）
    rotation?: number       // 旋转角度（弧度）
  ): void;

  // 文字
  drawText(
    text: string,
    x: number, y: number,
    options?: {
      font?: string;
      color?: string;
      align?: CanvasTextAlign;
      baseline?: CanvasTextBaseline;
      shadow?: boolean;
    }
  ): void;

  // 状态保存/恢复（用于变换）
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  scale(x: number, y: number): void;

  // Canvas 尺寸
  resize(width: number, height: number): void;
}
```

### 2.7 游戏引擎 `src/core/engine.ts`

```typescript
import { InputManager } from './input';
import { Renderer } from './renderer';
import { Camera } from './camera';
import { AssetLoader } from './asset-loader';
import { CollisionSystem } from './collision';
import { Entity } from '../entities/entity';
import { GameState } from '../types';

export class GameEngine {
  // 核心模块
  readonly canvas: HTMLCanvasElement;
  readonly renderer: Renderer;
  readonly input: InputManager;
  readonly camera: Camera;
  readonly assets: AssetLoader;
  readonly collision: CollisionSystem;

  // 游戏状态
  gameState: GameState = 'loading';
  entities: Entity[] = [];
  entitiesToAdd: Entity[] = [];    // 延迟添加，避免迭代中修改数组
  entitiesToRemove: Entity[] = [];

  // 时间
  private lastTimestamp: number = 0;
  private deltaTime: number = 0;
  private fixedTimeStep: number = 1000 / 60;  // 16.67ms
  private accumulator: number = 0;

  // 性能
  private fps: number = 0;
  private frameCount: number = 0;
  private fpsTimer: number = 0;

  constructor();

  // 生命周期
  async init(): Promise<void>;            // 加载资源、初始化所有子系统
  start(): void;                          // 启动游戏循环
  private gameLoop(timestamp: number): void;
  private fixedUpdate(dt: number): void;  // 固定时间步长更新（物理/战斗）
  private update(dt: number): void;       // 可变步长更新（动画/视觉）
  private render(): void;

  // 实体管理
  addEntity(entity: Entity): void;
  removeEntity(entity: Entity): void;
  getEntitiesByType<T extends Entity>(type: new (...args: any[]) => T): T[];
  getPlayer(): Player | null;

  // 状态切换
  setState(state: GameState): void;

  // 性能监控
  getFPS(): number;
}
```

**`gameLoop` 核心逻辑（伪代码）：**

```
gameLoop(timestamp):
    deltaTime = timestamp - lastTimestamp
    lastTimestamp = timestamp
    accumulator += deltaTime

    // 固定步长更新（物理/碰撞）
    while accumulator >= fixedTimeStep:
        fixedUpdate(fixedTimeStep)
        accumulator -= fixedTimeStep

    // 可变步长更新（动画/渲染插值）
    update(deltaTime)

    // 渲染
    render()

    // 帧末清理
    input.lateUpdate()
    flush entity add/remove queues

    requestAnimationFrame(gameLoop)
```

### 2.8 入口文件 `src/main.ts`

```typescript
import { GameEngine } from './core/engine';

async function main() {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  canvas.width = 1280;
  canvas.height = 720;

  const engine = new GameEngine(canvas);
  await engine.init();
  engine.start();
}

main().catch(console.error);
```

### 2.9 阶段一验收标准

| 项 | 验收条件 |
|---|---|
| Canvas 初始化 | 页面打开后显示 1280×720 黑色画布，居中 |
| 主循环 | `requestAnimationFrame` 驱动，`console.log` 显示稳定 ~60 FPS |
| 输入测试 | 按下方向键后在画布上绘制一个彩色方块跟随移动 |
| 摄像机 | 方块移动时摄像机平滑跟随，关卡边界有约束 |
| 资源加载 | 打印加载进度百分比，完成后进入主循环 |

---

## 3. 阶段二：核心战斗（第 3–5 周）

### 3.1 实体基类 `src/entities/entity.ts`

```typescript
export abstract class Entity {
  id: string;                       // 唯一标识（crypto.randomUUID()）
  position: Vector2;
  velocity: Vector2;
  facing: Direction = 'down';
  state: EntityState = 'idle';
  active: boolean = true;

  // 碰撞体
  collisionLayer: CollisionLayer;
  bounds: Rect;                     // 碰撞体（相对于 position 的偏移和尺寸）

  // 精灵
  spriteSheet: HTMLImageElement | null = null;
  frameWidth: number = 32;
  frameHeight: number = 32;
  currentFrame: number = 0;
  animationTimer: number = 0;
  animationSpeed: number = 150;     // 每帧持续 ms

  // 生命值
  hp: number = 100;
  maxHP: number = 100;
  isInvincible: boolean = false;
  invincibleTimer: number = 0;

  // 引擎引用（由引擎注入）
  engine!: GameEngine;

  constructor(position: Vector2);

  // 生命周期（子类可覆写）
  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 通用方法
  move(direction: Vector2, speed: number, deltaTime: number): void;
  takeDamage(amount: number, source?: Entity): void;
  heal(amount: number): void;
  die(): void;
  isDead(): boolean;

  // 动画
  protected updateAnimation(deltaTime: number): void;
  protected setAnimation(name: string): void;

  // 碰撞体（世界坐标）
  getWorldBounds(): Rect;

  // 工具方法
  distanceTo(other: Entity): number;
  directionTo(other: Entity): Vector2;
  angleTo(other: Entity): number;
}
```

### 3.2 玩家实体 `src/entities/player.ts`

```typescript
export class Player extends Entity {
  stats: PlayerStats;
  equipment: EquipmentSlots;
  inventory: InventoryItem[];

  // 战斗状态
  isAttacking: boolean = false;
  isDodging: boolean = false;
  isBlocking: boolean = false;
  isExhausted: boolean = false;       // 体力耗尽惩罚

  // 连击系统
  attackCombo: number = 0;
  lastAttackTime: number = 0;
  comboWindow: number = 500;          // 连击窗口(ms)
  attackHitboxActive: boolean = false;
  attackHitboxTimer: number = 0;

  // 体力系统
  stamina: number = 100;
  staminaRecoveryRate: number = 15;   // 每秒恢复
  staminaRecoveryDelay: number = 0;   // 攻击/闪避后延迟恢复(ms)
  staminaRecoveryDelayMax: number = 500;

  // 闪避
  dodgeTimer: number = 0;
  dodgeDuration: number = 300;        // 闪避总时长(ms)
  dodgeSpeed: number = 400;           // 闪避速度(px/s)
  dodgeDirection: Vector2 = { x: 0, y: 0 };

  // 无敌帧
  iFrameDuration: number = 300;       // 无敌帧时长(ms)

  // 血迹（死亡相关）
  bloodstain: { position: Vector2; souls: number } | null = null;

  constructor(position: Vector2);

  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 输入处理
  private handleMovement(deltaTime: number): void;
  private handleCombat(): void;

  // 战斗动作
  lightAttack(): void;               // 消耗10体力，可连击(3段)
  heavyAttack(): void;               // 消耗25体力，蓄力攻击
  dodge(): void;                     // 消耗20体力，进入闪避状态
  startBlock(): void;                // 持续消耗体力
  stopBlock(): void;
  useItem(itemIndex: number): void;  // 使用背包道具

  // 体力系统
  private updateStamina(deltaTime: number): void;
  private consumeStamina(amount: number): void;
  private canAct(): boolean;         // 体力 > 0 且未耗尽

  // 闪避系统
  private updateDodge(deltaTime: number): void;
  private getDodgeDistance(): number; // 根据装备重量计算

  // 伤害处理（覆写）
  takeDamage(amount: number, source?: Entity): void;

  // 死亡处理
  die(): void;                       // 1. 丢弃灵魂到血迹 2. 标记死亡 3. 触发死亡UI

  // 升级
  canLevelUp(): boolean;             // 灵魂 >= 升级消耗
  getLevelUpCost(): number;          // 等级×50+100
  levelUp(stat: keyof PlayerStats): void;

  // 重生（在篝火复活）
  respawn(bonfirePosition: Vector2): void;

  // 拾取血迹
  collectBloodstain(): void;

  // 伤害计算
  private calculateDamage(): number;
  private getEquippedWeaponData(): WeaponData | null;
  private getTotalWeight(): number;
}
```

**玩家精灵图帧定义：**

| 状态 | 方向数 | 帧数 | 总帧 |
|---|---|---|---|
| 站立 idle | 8 | 2 | 16 |
| 行走 walk | 8 | 4 | 32 |
| 攻击 attack | 8 | 4 | 32 |
| 闪避 dodge | 8 | 3 | 24 |
| 格挡 block | 8 | 1 | 8 |
| 死亡 dead | 1 | 6 | 6 |
| **合计** | | | **118 帧** |

精灵图规格：每帧 32×32px，总尺寸 384×118px（12列×10行，按状态分行）。

### 3.3 敌人实体 `src/entities/enemy.ts`

```typescript
export class Enemy extends Entity {
  enemyData: EnemyData;
  ai: EnemyAI;

  // 战斗
  isAttacking: boolean = false;
  attackCooldownTimer: number = 0;
  canBlock: boolean;
  isBlocking: boolean = false;

  // 掉落
  drops: Array<{ itemId: string; chance: number }>;
  soulsReward: number;

  // 警戒
  alertTimer: number = 0;
  patrolPoints: Vector2[];
  currentPatrolIndex: number = 0;
  waitTimer: number = 0;             // 巡逻到达点后的等待时间

  constructor(position: Vector2, data: EnemyData, patrolPoints: Vector2[]);

  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // AI委托
  private updateAI(deltaTime: number): void;

  // 战斗
  performAttack(): void;
  performBlock(): void;
  stopBlock(): void;

  // 死亡处理
  die(): void;                       // 掉落物品、奖励灵魂、播放死亡动画、延迟移除

  // 受伤（覆写）
  takeDamage(amount: number, source?: Entity): void;  // 被击中硬直
}
```

### 3.4 敌人AI系统 `src/systems/ai.ts`

```typescript
export class EnemyAI {
  state: AIState = 'patrol';
  target: Entity | null = null;

  // 配置
  private detectionRange: number;
  private attackRange: number;
  private attackCooldown: number;
  private alertDuration: number = 1000;    // 警戒持续时间(ms)
  private retreatDistance: number = 200;

  constructor(enemy: Enemy);

  update(deltaTime: number): void;

  // 巡逻逻辑
  private doPatrol(deltaTime: number): void;
  //  → 沿 patrolPoints 移动，到达后等待 2-5 秒
  //  → 移动速度 = speed × 0.5

  // 警戒逻辑
  private doAlert(deltaTime: number): void;
  //  → 面向玩家，alertTimer 倒计时
  //  → 倒计时结束后进入 combat

  // 战斗逻辑
  private doCombat(deltaTime: number): void;
  //  → 距离 > attackRange: 追击玩家（speed × 1.0）
  //  → 距离 <= attackRange:
  //      - 70%概率: performAttack()
  //      - 30%概率: 等待（观察玩家行为）
  //      - 如果玩家正在攻击且 canBlock: 50%概率格挡
  //  → 攻击冷却计时

  // 撤退逻辑
  private doRetreat(deltaTime: number): void;
  //  → 远离玩家方向移动
  //  → 距离 > detectionRange + 50: 回到 patrol

  // 检测逻辑
  private detectPlayer(): void;
  //  → 计算与玩家距离
  //  → distance < detectionRange && 视线无遮挡: 转入 alert
  //  → distance > detectionRange × 1.5: 转入 retreat
}
```

### 3.5 碰撞系统 `src/core/collision.ts`

```typescript
export class CollisionSystem {
  // 碰撞回调映射
  private handlers: Map<string, (a: Entity, b: Entity) => void>;

  constructor();

  // 主检测入口（每帧调用）
  check(entities: Entity[]): void;

  // AABB碰撞检测
  private isColliding(a: Entity, b: Entity): boolean;

  // 碰撞过滤（只检测应该碰撞的层对）
  private shouldCheck(a: CollisionLayer, b: CollisionLayer): boolean;

  // 碰撞解析
  private resolveCollision(a: Entity, b: Entity): void;

  // 碰撞层对矩阵
  private initCollisionMatrix(): void;
  /*
  碰撞矩阵:
  player   ↔ wall      → 阻止移动
  player   ↔ item      → 触发拾取
  player   ↔ trigger   → 触发区域事件
  player-attack ↔ enemy → 对敌方造成伤害
  enemy-attack ↔ player → 对玩家造成伤害
  player   ↔ enemy     → 接触伤害（可选）
  */
}
```

**空间优化（后续迭代）：**
- 第一版：O(n²) 暴力检测
- 优化版：将地图分成 64×64 的格子，每个格子存储该区域的实体列表，只检测同一格和相邻格的实体对

### 3.6 战斗系统 `src/systems/combat.ts`

```typescript
export class CombatSystem {
  update(deltaTime: number, entities: Entity[]): void;

  // 伤害计算
  calculatePhysicalDamage(
    attacker: { strength: number; dexterity: number; weapon: WeaponData | null },
    defender: { defense: number; armor: ArmorData | null }
  ): number;

  // 攻击判定（在攻击动画的特定帧生效）
  checkAttackHitbox(attacker: Entity, attackBounds: Rect, targets: Entity[]): Entity[];

  // 背后攻击加成
  isBackAttack(attacker: Entity, defender: Entity): boolean;
  //  → 计算攻击者是否在防御者背后（方向向量点积 < -0.5）

  // 弹反判定
  checkParry(defender: Entity, attacker: Entity): boolean;
  //  → 完美时机格挡（按下格挡后200ms内）弹反成功
  //  → 弹反成功：防御者不受伤，攻击者进入硬直2秒

  // 硬直处理
  applyStagger(target: Entity, duration: number): void;
}
```

### 3.7 粒子系统 `src/effects/particle.ts`

```typescript
interface Particle {
  position: Vector2;
  velocity: Vector2;
  life: number;          // 剩余生命(ms)
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  gravity: number;
}

export class ParticleSystem {
  particles: Particle[] = [];
  maxParticles: number = 500;

  emit(config: {
    position: Vector2;
    count: number;
    speed: { min: number; max: number };
    angle: { min: number; max: number };  // 弧度
    life: { min: number; max: number };
    size: { min: number; max: number };
    color: string | string[];
    gravity?: number;
  }): void;

  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 预设效果
  emitBlood(position: Vector2, direction: Vector2): void;
  emitSparks(position: Vector2): void;
  emitSoulOrb(position: Vector2): void;
  emitHealEffect(position: Vector2): void;
}
```

### 3.8 伤害数字 `src/effects/damage-number.ts`

```typescript
interface DamageNumber {
  position: Vector2;
  text: string;
  color: string;        // 白色=普通, 黄色=暴击, 红色=玩家受伤
  life: number;         // 持续时间(ms)
  velocity: Vector2;    // 向上飘动
}

export class DamageNumberSystem {
  numbers: DamageNumber[] = [];

  spawn(position: Vector2, amount: number, type: 'normal' | 'critical' | 'player'): void;
  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;
}
```

### 3.9 阶段二验收标准

| 项 | 验收条件 |
|---|---|
| 玩家移动 | WASD 8方向移动，动画播放流畅 |
| 轻攻击 | J/左键触发3段连击，体力消耗正确 |
| 重攻击 | K/右键触发蓄力攻击，体力消耗25 |
| 闪避 | Space 触发闪避，有无敌帧，重量影响距离 |
| 格挡 | Shift 持续格挡，减伤50%，完美弹反窗口200ms |
| 体力系统 | 攻击/闪避消耗体力，非战斗15/秒恢复，耗尽后1.5秒无法行动 |
| 敌人AI | 能巡逻→发现玩家→追击→攻击→撤退 |
| 碰撞 | 玩家与墙壁碰撞阻止移动，攻击判定正确命中敌人 |
| 伤害显示 | 受伤时显示飘动的伤害数字 |
| 血液效果 | 受击产生粒子飞溅 |

---

## 4. 阶段三：游戏系统（第 6–8 周）

### 4.1 属性系统 `src/systems/stats.ts`

```typescript
export class StatsSystem {
  // 从基础属性计算派生属性
  calculateDerivedStats(stats: PlayerStats): PlayerStats {
    stats.maxHP = 400 + stats.vitality * 30;        // 每点生命力 +30 HP
    stats.maxStamina = 80 + stats.endurance * 5;    // 每点持久力 +5 体力
    stats.maxEquipLoad = 40 + stats.endurance * 2;  // 每点持久力 +2 负重
    return stats;
  }

  // 计算武器实际伤害（含属性加成）
  calculateWeaponDamage(
    weapon: WeaponData,
    stats: PlayerStats
  ): number {
    const baseDamage = weapon.damage;
    const strBonus = stats.strength * weapon.scaling.str;
    const dexBonus = stats.dexterity * weapon.scaling.dex;
    const intBonus = stats.intelligence * weapon.scaling.int;
    const fthBonus = stats.faith * weapon.scaling.fth;
    return Math.floor(baseDamage + strBonus + dexBonus + intBonus + fthBonus);
  }

  // 升级消耗
  getLevelUpCost(currentLevel: number): number {
    return currentLevel * 50 + 100;
  }

  // 执行升级
  levelUp(stats: PlayerStats, statToIncrease: keyof PlayerStats): boolean;
  //  → 检查灵魂是否足够
  //  → 扣除灵魂
  //  → stats.level += 1
  //  → stats[statToIncrease] += 1
  //  → 重新计算派生属性
}
```

**属性数值表：**

| 属性 | 初始值 | 每点加成 | 软上限 |
|---|---|---|---|
| 生命力 | 10 | +30 HP | 40 |
| 持久力 | 10 | +5 体力 / +2 负重 | 40 |
| 力气 | 10 | ×0.8 武器伤害加成 | 40 |
| 敏捷 | 10 | ×0.6 攻击速度加成 | 40 |
| 智力 | 10 | ×1.0 魔法伤害 | 50 |
| 信仰 | 10 | ×1.0 奇迹伤害 | 50 |

### 4.2 装备系统 `src/systems/equipment.ts`

```typescript
export class EquipmentSystem {
  // 装备/卸下
  equip(player: Player, itemId: string, slot: keyof EquipmentSlots): void;
  unequip(player: Player, slot: keyof EquipmentSlots): void;

  // 检查是否可装备（属性需求）
  canEquip(player: Player, item: WeaponData | ArmorData): boolean;

  // 获取当前装备总重量
  getTotalWeight(equipment: EquipmentSlots, inventory: InventoryItem[]): number;

  // 获取重量比率（影响翻滚）
  getWeightRatio(player: Player): number;  // totalWeight / maxEquipLoad

  // 获取翻滚类型
  getRollType(weightRatio: number): 'fast' | 'medium' | 'slow' | 'none';
  /*
  < 30%  → fast:  距离120px, 无敌帧300ms
  30-70% → medium: 距离80px,  无敌帧250ms
  70-100% → slow:  距离40px,  无敌帧200ms
  > 100% → none:   无法翻滚
  */

  // 切换武器槽（Tab键）
  switchWeaponSlot(player: Player): void;
}
```

### 4.3 背包系统 `src/systems/inventory.ts`

```typescript
export class InventorySystem {
  // 添加物品
  addItem(inventory: InventoryItem[], itemId: string, quantity?: number): boolean;
  //  → 如果物品可堆叠且已存在，累加数量
  //  → 否则添加新条目
  //  → 超过最大堆叠数（99）时返回 false

  // 移除物品
  removeItem(inventory: InventoryItem[], itemId: string, quantity?: number): boolean;

  // 使用物品
  useItem(player: Player, itemIndex: number): boolean;
  //  → 检查物品类型
  //  → consumable: 执行 effect
  //  → soul: 增加灵魂
  //  → humanity: 增加人性
  //  → 消耗后数量-1，数量为0则移除

  // 排序
  sortInventory(inventory: InventoryItem[]): void;
  //  → 按物品类型分组，再按名称排序

  // 查询
  getItemCount(inventory: InventoryItem[], itemId: string): number;
  hasItem(inventory: InventoryItem[], itemId: string): boolean;

  // 快捷道具栏（4个槽位）
  quickSlots: string[] = ['', '', '', ''];
  setQuickSlot(index: number, itemId: string): void;
  useQuickSlot(player: Player, index: number): void;
}
```

### 4.4 存档系统 `src/systems/save.ts`

```typescript
export class SaveSystem {
  private storageKey = 'dark-souls-web-save';
  private maxSlots = 3;

  // 保存
  save(slot: number, data: SaveData): void;
  //  → localStorage.setItem(`${storageKey}-${slot}`, JSON.stringify(data))

  // 读取
  load(slot: number): SaveData | null;
  //  → JSON.parse(localStorage.getItem(...))
  //  → 版本校验

  // 删除存档
  deleteSave(slot: number): void;

  // 检查是否有存档
  hasSave(slot: number): boolean;

  // 获取存档摘要（用于存档选择界面）
  getSaveSummary(slot: number): {
    exists: boolean;
    level?: number;
    playTime?: string;
    location?: string;
    timestamp?: number;
  } | null;

  // 自动保存（进入篝火时）
  autoSave(engine: GameEngine): void;

  // 构建存档数据
  buildSaveData(engine: GameEngine): SaveData;

  // 应用存档数据
  applySaveData(engine: GameEngine, data: SaveData): void;
}
```

**存档数据结构示例：**

```json
{
  "version": "1.0.0",
  "timestamp": 1700000000000,
  "player": {
    "stats": { "level": 15, "souls": 3200, "vitality": 15, ... },
    "equipment": { "weapon1": "long-sword", "helmet": null, ... },
    "inventory": [{ "itemId": "estus-flask", "quantity": 3 }, ...],
    "position": { "x": 500, "y": 300 },
    "currentLevel": "level-01"
  },
  "bonfires": ["bonfire-01", "bonfire-02"],
  "defeatedEnemies": ["boss-ash-judge"],
  "openedChests": ["chest-01", "chest-03"],
  "unlockedShortcuts": ["shortcut-01"],
  "bloodstain": null
}
```

### 4.5 游戏数据 `src/data/`

#### `weapons.json`

```json
[
  {
    "id": "dagger",
    "name": "匕首",
    "type": "dagger",
    "damage": 80,
    "scaling": { "str": 0.2, "dex": 0.8, "int": 0, "fth": 0 },
    "weight": 1.5,
    "staminaCost": 8,
    "attackSpeed": 300,
    "range": 20,
    "comboLength": 4,
    "description": "暗杀者的武器，攻速极快但伤害较低"
  },
  {
    "id": "long-sword",
    "name": "长剑",
    "type": "straight-sword",
    "damage": 120,
    "scaling": { "str": 0.5, "dex": 0.5, "int": 0, "fth": 0 },
    "weight": 3.0,
    "staminaCost": 10,
    "attackSpeed": 400,
    "range": 28,
    "comboLength": 3,
    "description": "标准的直剑，平衡且可靠"
  },
  {
    "id": "greatsword",
    "name": "巨剑",
    "type": "greatsword",
    "damage": 200,
    "scaling": { "str": 0.9, "dex": 0.1, "int": 0, "fth": 0 },
    "weight": 8.0,
    "staminaCost": 20,
    "attackSpeed": 600,
    "range": 36,
    "comboLength": 2,
    "description": "沉重的大剑，一击可碎骨"
  },
  {
    "id": "spear",
    "name": "长枪",
    "type": "spear",
    "damage": 100,
    "scaling": { "str": 0.3, "dex": 0.7, "int": 0, "fth": 0 },
    "weight": 4.0,
    "staminaCost": 12,
    "attackSpeed": 450,
    "range": 40,
    "comboLength": 3,
    "description": "保持距离的刺击武器"
  },
  {
    "id": "sorcerer-staff",
    "name": "法师杖",
    "type": "staff",
    "damage": 60,
    "scaling": { "str": 0, "dex": 0, "int": 1.0, "fth": 0 },
    "weight": 2.0,
    "staminaCost": 15,
    "attackSpeed": 500,
    "range": 120,
    "comboLength": 1,
    "description": "释放魔法弹的法杖"
  }
]
```

#### `enemies.json`

```json
[
  {
    "id": "undead-soldier",
    "name": "不死士兵",
    "category": "small",
    "baseHP": 200,
    "damage": 30,
    "defense": 10,
    "speed": 60,
    "detectionRange": 150,
    "attackRange": 30,
    "attackDelay": 400,
    "attackCooldown": 1200,
    "soulsReward": 50,
    "drops": [
      { "itemId": "titanite-shard", "chance": 0.3 }
    ]
  },
  {
    "id": "skeleton",
    "name": "骷髅",
    "category": "small",
    "baseHP": 150,
    "damage": 35,
    "defense": 5,
    "speed": 80,
    "detectionRange": 120,
    "attackRange": 28,
    "attackDelay": 350,
    "attackCooldown": 1000,
    "soulsReward": 40,
    "drops": [
      { "itemId": "bone-shard", "chance": 0.4 }
    ]
  },
  {
    "id": "black-knight",
    "name": "黑骑士",
    "category": "elite",
    "baseHP": 800,
    "damage": 80,
    "defense": 40,
    "speed": 50,
    "detectionRange": 200,
    "attackRange": 35,
    "attackDelay": 500,
    "attackCooldown": 2000,
    "soulsReward": 500,
    "drops": [
      { "itemId": "black-knight-sword", "chance": 0.05 }
    ]
  },
  {
    "id": "ash-judge",
    "name": "灰烬审判者",
    "category": "boss",
    "baseHP": 2500,
    "damage": 60,
    "defense": 25,
    "speed": 45,
    "detectionRange": 400,
    "attackRange": 40,
    "attackDelay": 600,
    "attackCooldown": 1500,
    "soulsReward": 3000,
    "drops": [
      { "itemId": "ash-judge-soul", "chance": 1.0 }
    ]
  }
]
```

#### `items.json`

```json
[
  {
    "id": "estus-flask",
    "name": "原素瓶",
    "type": "consumable",
    "description": "篝火赐予的祝福，恢复生命",
    "stackable": false,
    "maxStack": 1,
    "effect": { "type": "heal", "value": 500 }
  },
  {
    "id": "green-blossom",
    "name": "绿花草",
    "type": "consumable",
    "description": "短暂提升体力恢复速度",
    "stackable": true,
    "maxStack": 10,
    "effect": { "type": "restore-stamina", "value": 30 }
  },
  {
    "id": "soul-of-lost-undead",
    "name": "遗失不死人灵魂",
    "type": "soul",
    "description": "使用后获得200灵魂",
    "stackable": true,
    "maxStack": 99,
    "effect": { "type": "gain-souls", "value": 200 }
  },
  {
    "id": "humanity",
    "name": "人性",
    "type": "humanity",
    "description": "恢复为人形态",
    "stackable": true,
    "maxStack": 99,
    "effect": { "type": "gain-humanity", "value": 1 }
  },
  {
    "id": "titanite-shard",
    "name": "楔形石碎片",
    "type": "material",
    "description": "用于强化武器的基础材料",
    "stackable": true,
    "maxStack": 99
  }
]
```

### 4.6 阶段三验收标准

| 项 | 验收条件 |
|---|---|
| 属性系统 | 玩家有6大属性，升级时灵魂消耗正确，派生属性实时计算 |
| 武器系统 | 5种武器可装备，属性加成影响伤害 |
| 防具系统 | 3种防具可装备，重量影响翻滚类型 |
| 背包界面 | E键打开背包，可查看/使用/装备物品 |
| 物品拾取 | 地面物品靠近后按E拾取，自动堆叠 |
| 存档系统 | 篝火处自动保存，关闭浏览器后重新打开可读档 |
| 死亡机制 | 死亡时灵魂掉落血迹，重生后可拾取，二次死亡灵魂消失 |

---

## 5. 阶段四：关卡设计（第 9–11 周）

### 5.1 瓦片地图系统 `src/levels/tilemap.ts`

```typescript
interface Tileset {
  image: HTMLImageElement;
  tileWidth: number;   // 32
  tileHeight: number;  // 32
  columns: number;     // 精灵图每行瓦片数
}

interface TileLayer {
  name: string;
  data: number[];      // 瓦片ID数组，-1表示空
  width: number;       // 地图宽度（瓦片数）
  height: number;      // 地图高度（瓦片数）
  collision: boolean;  // 是否为碰撞层
  visible: boolean;
}

interface ObjectGroup {
  name: string;
  objects: MapObject[];
}

interface MapObject {
  id: string;
  type: string;         // 'spawn' | 'enemy' | 'item' | 'bonfire' | 'trigger' | 'shortcut' | 'trap'
  position: Vector2;
  width: number;
  height: number;
  properties: Record<string, any>;
}

export class Tilemap {
  layers: TileLayer[];
  objectGroups: ObjectGroup[];
  tileset: Tileset;
  width: number;        // 地图宽度（像素）
  height: number;       // 地图高度（像素）
  tileWidth: number;
  tileHeight: number;

  // 从Tiled JSON加载
  static fromTiledJSON(json: any, tileset: Tileset): Tilemap;

  // 渲染可见区域（只渲染摄像机视口内的瓦片）
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 获取碰撞瓦片列表
  getCollisionRects(): Rect[];

  // 获取指定类型的物体
  getObjectsByType(type: string): MapObject[];

  // 获取玩家出生点
  getSpawnPoint(): Vector2;
}
```

**渲染优化：** 只渲染摄像机视口内的瓦片。
```
startCol = Math.floor(camera.x / tileWidth)
endCol = Math.ceil((camera.x + viewportWidth) / tileWidth)
startRow = Math.floor(camera.y / tileHeight)
endRow = Math.ceil((camera.y + viewportHeight) / tileHeight)
```

### 5.2 关卡基类 `src/levels/level.ts`

```typescript
export abstract class Level {
  id: string;
  name: string;
  tilemap: Tilemap;
  entities: Entity[];            // 本关卡的实体
  bonfires: Bonfire[];           // 本关卡的篝火
  spawnPoint: Vector2;

  // 环境
  ambientLight: number = 0.3;   // 环境光亮度 (0~1)
  lightSources: LightSource[];  // 光源（篝火、火把）

  constructor(id: string, name: string);

  // 加载关卡
  async load(engine: GameEngine): Promise<void>;

  // 重置（篝火休息后）
  reset(): void;

  // 更新（环境效果、陷阱等）
  update(deltaTime: number): void;

  // 渲染
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 光照系统
  private renderLighting(ctx: CanvasRenderingContext2D, camera: Camera): void;
  //  → 先渲染全屏暗色遮罩 (alpha = 1 - ambientLight)
  //  → 在每个光源位置渲染径向渐变（additive blending 或 destination-out）
}

interface LightSource {
  position: Vector2;
  radius: number;
  intensity: number;   // 0~1
  color: string;       // '#ff8844' 暖色调
  flicker: boolean;    // 篝火闪烁效果
}
```

### 5.3 关卡一：火焰链接之墓穴 `src/levels/level-01.ts`

```typescript
export class Level01 extends Level {
  constructor() {
    super('level-01', '火焰链接之墓穴');
  }

  async load(engine: GameEngine): Promise<void> {
    // 1. 加载瓦片地图
    // 2. 创建实体（见下方房间设计）
    // 3. 放置篝火
    // 4. 放置陷阱
    // 5. 放置物品
  }
}
```

**房间详细设计：**

| 房间 | 尺寸(瓦片) | 内容 | 敌人 | 物品 |
|---|---|---|---|---|
| 篝火#1 | 6×6 | 篝火、玩家出生点 | 无 | 原素瓶×1 |
| 起始大厅 | 20×15 | 教学提示文字 | 无 | 无 |
| 第一敌人 | 10×10 | 教学战斗 | 不死士兵×1 | 无 |
| 地下通道 | 30×5 | 走廊、尖刺陷阱×2 | 不死士兵×2 | 绿花草×2 |
| 宝箱房 | 8×8 | 宝箱(开门触发) | 骷髅×3 (伏击) | 长剑/楔形石×3 |
| Boss房间 | 20×20 | Boss竞技场 | 灰烬审判者 | Boss灵魂 |
| 篝火#2 | 6×6 | 篝火 | 无 | 无 |

**陷阱定义：**

```typescript
interface Trap {
  type: 'spike' | 'arrow' | 'boulder';
  position: Vector2;
  triggerArea: Rect;
  damage: number;
  cooldown: number;        // 重置时间(ms)
  isActive: boolean;
}
```

- **尖刺陷阱**：踩中触发区后 0.5 秒尖刺弹出，造成 50 伤害，3 秒重置
- **箭矢陷阱**：踩中触发后从墙壁射出箭矢，飞行速度 300px/s，造成 30 伤害

### 5.4 篝火实体 `src/entities/bonfire.ts`

```typescript
export class Bonfire extends Entity {
  bonfireId: string;
  name: string;
  isActivated: boolean = false;

  // 篝火火焰粒子
  private fireParticles: ParticleSystem;
  // 篝火光照
  lightSource: LightSource;

  // 互动范围
  interactRange: number = 40;

  constructor(position: Vector2, id: string, name: string);

  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 激活篝火
  activate(): void;

  // 互动
  interact(player: Player, engine: GameEngine): void;
  //  → 打开篝火菜单
  //  → 选项：休息 | 升级 | 强化武器 | 传送

  // 休息
  rest(player: Player, engine: GameEngine): void;
  //  → 完全恢复 HP 和体力
  //  → 重置当前关卡所有敌人
  //  → 自动存档
  //  → 设置重生点
}
```

### 5.5 Boss实体 `src/entities/boss.ts`

```typescript
export class Boss extends Enemy {
  bossId: string;
  currentPhase: BossPhase = 1;
  phaseThresholds: number[] = [1.0, 0.5, 0.25];

  // Boss特殊技能
  private phaseAbilities: Map<BossPhase, BossAbility[]>;

  // Boss状态
  isTransitioning: boolean = false;    // 阶段转换中

  constructor(position: Vector2, data: EnemyData);

  update(deltaTime: number): void;

  // 阶段检测
  private checkPhaseTransition(): void;
  //  → HP低于阈值时触发阶段转换
  //  → 阶段转换时：短暂无敌、播放转换动画、切换技能组

  // 各阶段技能
  private getPhase1Abilities(): BossAbility[];
  //  → 横扫斩击: 范围120°扇形
  //  → 盾牌冲锋: 直线冲刺，带击退
  //  → 盾击反制: 玩家攻击时格挡反击

  private getPhase2Abilities(): BossAbility[];
  //  → 火焰附魔: 武器附加火焰伤害，攻击力+50%
  //  → 火焰冲刺: 冲刺路径留下火焰
  //  → 攻击速度+30%

  private getPhase3Abilities(): BossAbility[];
  //  → 混沌火焰: 范围AOE，地面火焰圈
  //  → 地面火焰波: 360°火焰波向外扩散
  //  → 狂暴连击: 连续5次攻击，每次方向不同

  // Boss特定AI覆写
  private doCombat(deltaTime: number): void;
}

interface BossAbility {
  name: string;
  cooldown: number;
  damage: number;
  range: number;
  execute: (boss: Boss, target: Entity) => void;
}
```

**灰烬审判者数值：**

| 参数 | 阶段1 | 阶段2 | 阶段3 |
|---|---|---|---|
| HP | 2500 | 1250 | 625 |
| 攻击力 | 60 | 90(+火焰50%) | 100(+混沌80%) |
| 攻击速度 | 1.0x | 1.3x | 1.5x |
| 移动速度 | 1.0x | 1.2x | 1.4x |
| 技能数 | 3 | 4(+火焰冲刺) | 6(全开) |

### 5.6 物品掉落实体 `src/entities/item-drop.ts`

```typescript
export class ItemDrop extends Entity {
  itemId: string;
  quantity: number;
  bobTimer: number = 0;       // 上下浮动动画
  isGlowing: boolean = true;  // 发光提示

  // 物品来源
  source: 'enemy-drop' | 'chest' | 'world';

  constructor(position: Vector2, itemId: string, quantity?: number);

  update(deltaTime: number): void;
  render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  // 被拾取
  collect(player: Player): void;
}
```

### 5.7 阶段四验收标准

| 项 | 验收条件 |
|---|---|
| 瓦片地图 | 地图正确加载，只渲染可见区域，性能稳定 |
| 光照系统 | 全屏暗色遮罩+篝火/火把光源，火焰闪烁效果 |
| 房间设计 | 7个房间连通，墙壁碰撞正确 |
| 敌人放置 | 每个房间有正确的敌人配置，篝火休息后重置 |
| 陷阱系统 | 尖刺/箭矢陷阱触发正确，有视觉提示 |
| 篝火系统 | 互动打开菜单，休息恢复HP/重置敌人/保存 |
| Boss战 | 3阶段转换流畅，技能表现独特，有阶段转换动画 |
| 捷径系统 | 击杀特定敌人/触发机关后打开捷径 |

---

## 6. 阶段五：打磨与内容（第 12–13 周）

### 6.1 HUD系统 `src/ui/hud.ts`

```typescript
export class HUD {
  // 布局常量（屏幕左下角）
  private static readonly HP_BAR = { x: 20, y: 660, width: 250, height: 20 };
  private static readonly STAMINA_BAR = { x: 20, y: 690, width: 250, height: 14 };
  private static readonly SOULS_TEXT = { x: 20, y: 650 };
  private static readonly QUICK_SLOTS = { x: 540, y: 680, slotSize: 40, gap: 5 };
  private static readonly BOSS_HP = { x: 260, y: 30, width: 760, height: 20 };

  // 动画状态
  private hpDisplay: number = 1;    // 实际HP的显示值（缓慢追赶真实值）
  private staminaDisplay: number = 1;

  render(ctx: CanvasRenderingContext2D, player: Player, boss?: Boss): void;

  // HP条
  private renderHPBar(ctx: CanvasRenderingContext2D, player: Player): void;
  //  → 背景：深灰(#333)
  //  → 实际HP：深红(#8B0000)
  //  → 显示HP（延迟追赶）：红色(#FF0000)
  //  → 边框：金色(#C8A84E)

  // 体力条
  private renderStaminaBar(ctx: CanvasRenderingContext2D, player: Player): void;
  //  → 背景：深灰
  //  → 体力：绿(#4CAF50)
  //  → 耗尽时变红闪烁

  // 灵魂数
  private renderSouls(ctx: CanvasRenderingContext2D, souls: number): void;
  //  → 右下角显示"灵魂: XXX"

  // 快捷道具栏
  private renderQuickSlots(ctx: CanvasRenderingContext2D, player: Player): void;
  //  → 底部中央4个小方框
  //  → 选中高亮

  // Boss血条
  private renderBossHP(ctx: CanvasRenderingContext2D, boss: Boss): void;
  //  → 屏幕顶部居中
  //  → Boss名字 + 血条
  //  → 阶段分段显示（不同颜色）
}
```

**HUD布局参考：**

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│                   [Boss名] ████████████░░░░  Boss HP    │
│                                                         │
│                                                         │
│                                                         │
│                                                         │
│                                                         │
│                                                         │
│                                                         │
│ 灵魂: 3200                           [道具1][道具2]...   │
│ ████████████████░░░░ HP                                  │
│ ██████████████████░  Stamina                             │
└─────────────────────────────────────────────────────────┘
```

### 6.2 主菜单 `src/ui/menu.ts`

```typescript
export class MainMenu {
  private selectedOption: number = 0;
  private options: string[] = ['新的游戏', '继续游戏', '设置', '退出'];
  private saveSlots: SaveSummary[] = [];

  // 菜单状态
  private menuState: 'main' | 'save-select' | 'settings' = 'main';

  // 背景动画（火焰粒子）
  private bgParticles: ParticleSystem;
  private titleAlpha: number = 0;     // 标题淡入

  render(ctx: CanvasRenderingContext2D): void;
  handleInput(input: InputManager): void;

  // 菜单项
  private renderMainMenu(ctx: CanvasRenderingContext2D): void;
  //  → 游戏标题（大号哥特字体，金色）
  //  → 菜单选项（上下选择，金色高亮）
  //  → 按钮说明（底部）

  // 存档选择
  private renderSaveSelect(ctx: CanvasRenderingContext2D): void;
  //  → 3个存档槽位
  //  → 每个显示：等级、位置、游玩时间
  //  → 空槽位显示"空"

  // 设置
  private renderSettings(ctx: CanvasRenderingContext2D): void;
  //  → 音乐音量 (0~100)
  //  → 音效音量 (0~100)
  //  → 全屏切换
}
```

### 6.3 背包界面 `src/ui/inventory-ui.ts`

```typescript
export class InventoryUI {
  private selectedCategory: number = 0;
  private categories = ['全部', '武器', '防具', '消耗品', '材料', '关键物品'];
  private selectedIndex: number = 0;
  private scrollOffset: number = 0;

  // 左右分栏
  private leftPanel: InventoryItem[];    // 背包物品列表
  private rightPanel: ItemDetail;        // 选中物品详情

  render(ctx: CanvasRenderingContext2D, player: Player): void;
  handleInput(input: InputManager): void;

  // 左侧列表
  private renderItemList(ctx: CanvasRenderingContext2D): void;
  //  → 分类标签页
  //  → 物品列表（图标+名称+数量）
  //  → 选中高亮

  // 右侧详情
  private renderItemDetail(ctx: CanvasRenderingContext2D): void;
  //  → 物品名称
  //  → 物品图标（大）
  //  → 描述文字
  //  → 属性数值
  //  → 操作按钮（使用/装备/丢弃）

  // 装备对比
  private renderEquipCompare(ctx: CanvasRenderingContext2D, current: WeaponData | ArmorData, new_: WeaponData | ArmorData): void;
  //  → 并排显示当前装备 vs 新装备
  //  → 数值变化用颜色标注（绿=提升，红=下降）
}
```

### 6.4 对话系统 `src/ui/dialog.ts`

```typescript
export class DialogSystem {
  private currentDialog: DialogData | null = null;
  private currentLineIndex: number = 0;
  private displayedText: string = '';
  private textTimer: number = 0;
  private charsPerSecond: number = 30;  // 打字机效果速度
  private isTextComplete: boolean = false;

  isActive: boolean = false;

  // 对话框布局
  private static readonly BOX = {
    x: 100, y: 520, width: 1080, height: 160,
    padding: 20,
    speakerY: 530,
    textY: 570,
  };

  // 开始对话
  startDialog(dialogId: string): void;

  // 更新
  update(deltaTime: number): void;

  // 渲染
  render(ctx: CanvasRenderingContext2D): void;
  //  → 半透明黑色背景框
  //  → 说话者名称（金色）
  //  → 文字（白色，打字机效果）
  //  → 选择支（如有）
  //  → 按键提示（底部 "按空格继续"）

  // 推进对话
  advance(): void;
  //  → 文字未显示完：立即显示全部
  //  → 文字已显示完：进入下一句
  //  → 有选项：等待玩家选择
  //  → 对话结束：关闭对话框

  // 处理选择
  handleChoice(index: number): void;
}
```

### 6.5 死亡界面 `src/ui/death-screen.ts`

```typescript
export class DeathScreen {
  private alpha: number = 0;            // 渐入
  private textAlpha: number = 0;        // 文字渐入（延迟）
  private isRespawning: boolean = false;

  render(ctx: CanvasRenderingContext2D): void;
  //  → 红色渐变遮罩渐入
  //  → 居中大字 "YOU DIED"（白色哥特字体）
  //  → 2秒后显示 "在篝火重生中..."
  //  → 3秒后执行重生

  update(deltaTime: number): void;

  // 触发死亡界面
  trigger(respawnCallback: () => void): void;
}
```

### 6.6 篝火菜单 `src/ui/bonfire-ui.ts`

```typescript
export class BonfireUI {
  private options = ['休息', '升级', '强化武器', '传送'];
  private selectedIndex: number = 0;
  isActive: boolean = false;

  // 升级子菜单
  private upgradeStats = ['生命力', '持久力', '力气', '敏捷', '智力', '信仰'];
  private selectedStat: number = 0;

  render(ctx: CanvasRenderingContext2D, player: Player): void;
  handleInput(input: InputManager): void;

  private renderMainMenu(ctx: CanvasRenderingContext2D): void;
  private renderUpgradeMenu(ctx: CanvasRenderingContext2D, player: Player): void;
  //  → 显示当前属性值和升级后预览值
  //  → 显示所需灵魂和当前灵魂
  //  → 确认/取消

  open(): void;
  close(): void;
}
```

### 6.7 音频系统 `src/core/audio.ts`

```typescript
export class AudioManager {
  private ctx: AudioContext;
  private masterGain: GainNode;
  private musicGain: GainNode;
  private sfxGain: GainNode;

  // 背景音乐
  private currentMusic: AudioBufferSourceNode | null = null;
  private musicVolume: number = 0.5;

  // 音效音量
  private sfxVolume: number = 0.7;

  constructor();

  // 背景音乐
  playMusic(key: string, loop?: boolean): void;
  stopMusic(fadeOutMs?: number): void;
  crossfadeMusic(newKey: string, fadeMs?: number): void;

  // 音效
  playSFX(key: string, volume?: number): void;
  playSFXAtPosition(key: string, position: Vector2, listenerPosition: Vector2): void;
  //  → 根据距离衰减音量
  //  → 超过500px不播放

  // 音量控制
  setMasterVolume(v: number): void;
  setMusicVolume(v: number): void;
  setSFXVolume(v: number): void;
}
```

**音效清单：**

| 音效 | 文件名 | 触发时机 |
|---|---|---|
| 轻攻击 | `sfx-swing-light.wav` | 玩家/敌人轻攻击 |
| 重攻击 | `sfx-swing-heavy.wav` | 重攻击蓄力释放 |
| 命中 | `sfx-hit.wav` | 攻击命中敌人 |
| 格挡 | `sfx-block.wav` | 成功格挡 |
| 弹反 | `sfx-parry.wav` | 完美弹反 |
| 闪避 | `sfx-dodge.wav` | 翻滚 |
| 受伤 | `sfx-hurt.wav` | 玩家受伤 |
| 死亡 | `sfx-death.wav` | 玩家死亡 |
| 拾取 | `sfx-pickup.wav` | 拾取物品 |
| 篝火点燃 | `sfx-bonfire.wav` | 激活篝火 |
| 篝火休息 | `sfx-rest.wav` | 篝火休息 |
| 升级 | `sfx-levelup.wav` | 角色升级 |
| 原素瓶 | `sfx-heal.wav` | 使用原素瓶 |
| Boss阶段转换 | `sfx-boss-phase.wav` | Boss进入新阶段 |
| 陷阱触发 | `sfx-trap.wav` | 陷阱触发 |

**背景音乐：**

| 场景 | 音乐文件 | 风格 |
|---|---|---|
| 主菜单 | `bgm-menu.mp3` | 低沉管风琴 |
| 墓穴探索 | `bgm-tomb.mp3` | 寂静/滴水声 |
| 战斗 | `bgm-combat.mp3` | 紧张弦乐 |
| Boss战 | `bgm-boss.mp3` | 激昂合唱 |
| 篝火 | `bgm-bonfire.mp3` | 温暖吉他 |

### 6.8 光照渲染优化

```typescript
// src/core/renderer.ts 中添加

// 使用离屏Canvas处理光照
private lightCanvas: HTMLCanvasElement;
private lightCtx: CanvasRenderingContext2D;

renderLighting(lights: LightSource[], camera: Camera): void {
  // 1. 在lightCanvas上绘制全屏暗色遮罩
  this.lightCtx.fillStyle = `rgba(0, 0, 0, ${1 - ambientLight})`;
  this.lightCtx.fillRect(0, 0, width, height);

  // 2. 使用 destination-out 模式"挖洞"（减去光照区域）
  this.lightCtx.globalCompositeOperation = 'destination-out';

  for (const light of lights) {
    const screenPos = camera.worldToScreen(light.position);
    const gradient = this.lightCtx.createRadialGradient(
      screenPos.x, screenPos.y, 0,
      screenPos.x, screenPos.y, light.radius * light.intensity
    );
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    this.lightCtx.fillStyle = gradient;
    this.lightCtx.fillRect(
      screenPos.x - light.radius, screenPos.y - light.radius,
      light.radius * 2, light.radius * 2
    );
  }

  // 3. 叠加光源颜色（暖色调）
  this.lightCtx.globalCompositeOperation = 'source-over';
  // ... 添加暖色叠加

  // 4. 将lightCanvas绘制到主canvas
  this.ctx.drawImage(this.lightCanvas, 0, 0);
}
```

### 6.9 阶段五验收标准

| 项 | 验收条件 |
|---|---|
| HUD | HP/体力条显示正确，延迟追赶动画，Boss血条支持 |
| 主菜单 | 标题画面+新游戏/继续/设置，火焰背景粒子 |
| 背包界面 | 分类筛选，物品详情，装备对比 |
| 对话系统 | 打字机效果，选择支，NPC互动 |
| 音效 | 所有战斗动作有音效，距离衰减 |
| 背景音乐 | 区域切换自动切换BGM，篝火特殊BGM |
| 光照 | 暗色遮罩+动态光源，火焰闪烁 |
| 死亡界面 | "YOU DIED"渐入，3秒后重生 |
| 性能 | 精灵批处理优化，目标60 FPS |

---

## 7. 阶段六：测试与发布（第 14 周）

### 7.1 测试清单

#### 功能测试

| 测试项 | 测试方法 | 预期结果 |
|---|---|---|
| 移动 | 8方向走动 | 无卡顿、穿墙 |
| 轻攻击连击 | 快速连按J | 3段连击流畅 |
| 体力耗尽 | 连续攻击至0体力 | 1.5秒无法行动 |
| 翻滚无敌 | 对着敌人翻滚 | 翻滚期间不受伤 |
| 弹反 | 攻击瞬间按格挡 | 攻击者硬直 |
| 背后攻击 | 从敌人背后攻击 | 伤害1.5倍 |
| 属性升级 | 篝火处升级 | 派生属性正确更新 |
| 装备切换 | Tab切换武器 | 攻击力/范围变化 |
| 死亡重生 | 被敌人杀死 | 灵魂掉落+篝火重生 |
| 血迹拾取 | 回到死亡点 | 灵魂恢复 |
| 二次死亡 | 不拾取血迹再次死亡 | 灵魂永久消失 |
| 存档读档 | 篝火休息后关闭重开 | 数据完整恢复 |
| Boss阶段 | 削Boss至各阶段阈值 | 阶段转换动画正确 |
| 篝火重置 | 休息后检查敌人 | 所有敌人重新出现 |

#### 性能测试

| 指标 | 目标值 |
|---|---|
| FPS | ≥ 55（目标60） |
| 首屏加载 | ≤ 3 秒 |
| 内存占用 | ≤ 200 MB |
| 输入延迟 | ≤ 16ms（一帧以内） |

### 7.2 数值平衡参考

#### 玩家初始数值

| 属性 | 值 |
|---|---|
| 等级 | 1 |
| 灵魂 | 0 |
| 生命力 | 10 → HP 700 |
| 持久力 | 10 → 体力 130, 负重 60 |
| 力气 | 10 |
| 敏捷 | 10 |
| 智力 | 10 |
| 信仰 | 10 |
| 初始武器 | 生锈直剑 (伤害80) |

#### 敌人数值对照表

| 敌人 | HP | 伤害 | 防御 | 击杀所需攻击(初始武器) | 玩家可承受攻击数(初始HP) |
|---|---|---|---|---|---|
| 不死士兵 | 200 | 30 | 10 | ~3次 | ~23次 |
| 骷髅 | 150 | 35 | 5 | ~2次 | ~20次 |
| 大老鼠 | 120 | 25+毒 | 8 | ~2次 | ~28次 |
| 黑骑士 | 800 | 80 | 40 | ~12次 | ~9次 |
| 灰烬审判者 | 2500 | 60-100 | 25 | ~30次 | ~12次 |

### 7.3 部署配置

```bash
# 构建
npm run build

# 产出目录 dist/ 包含:
# dist/index.html
# dist/assets/*.js
# dist/assets/*.css
# dist/assets/sprites/**/*
# dist/assets/audio/**/*
```

**部署选项：**

1. **GitHub Pages**（免费，适合个人项目）
   ```bash
   npm install -D gh-pages
   # package.json 添加:
   # "homepage": "https://username.github.io/dark-souls-web"
   # "scripts": { "deploy": "vite build && gh-pages -d dist" }
   npm run deploy
   ```

2. **Vercel / Netlify**（免费额度，自动部署）
   - 连接 GitHub 仓库
   - 构建命令：`npm run build`
   - 输出目录：`dist`

### 7.4 阶段六验收标准

| 项 | 验收条件 |
|---|---|
| Bug修复 | 所有已知Bug关闭 |
| 数值平衡 | 初始装备可通关第一关（死亡次数≤10为正常难度） |
| 新手引导 | 第一个房间有文字提示 |
| 部署 | 线上可访问，无404/报错 |
| 文档 | README含运行说明+截图 |

---

## 8. 文件实现顺序（全局）

### 第一优先级（核心骨架）

1. `src/types.ts`
2. `src/utils/math.ts`
3. `src/utils/random.ts`
4. `src/core/input.ts`
5. `src/core/renderer.ts`
6. `src/core/camera.ts`
7. `src/core/asset-loader.ts`
8. `src/core/engine.ts`
9. `src/entities/entity.ts`
10. `src/main.ts`
11. `index.html`
12. `package.json` / `tsconfig.json` / `vite.config.ts`

### 第二优先级（战斗核心）

13. `src/entities/player.ts`
14. `src/entities/enemy.ts`
15. `src/systems/ai.ts`
16. `src/systems/combat.ts`
17. `src/core/collision.ts`
18. `src/effects/particle.ts`
19. `src/effects/damage-number.ts`

### 第三优先级（游戏系统）

20. `src/systems/stats.ts`
21. `src/systems/equipment.ts`
22. `src/systems/inventory.ts`
23. `src/systems/save.ts`
24. `src/data/weapons.json`
25. `src/data/enemies.json`
26. `src/data/items.json`
27. `src/data/dialogs.json`

### 第四优先级（关卡内容）

28. `src/levels/tilemap.ts`
29. `src/levels/level.ts`
30. `src/entities/bonfire.ts`
31. `src/entities/boss.ts`
32. `src/entities/item-drop.ts`
33. `src/levels/level-01.ts`
34. `src/levels/level-02.ts`

### 第五优先级（UI与打磨）

35. `src/ui/hud.ts`
36. `src/ui/menu.ts`
37. `src/ui/inventory-ui.ts`
38. `src/ui/dialog.ts`
39. `src/ui/bonfire-ui.ts`
40. `src/ui/death-screen.ts`
41. `src/core/audio.ts`
42. `src/utils/helpers.ts`

---

## 9. 站桩测试（开发中的快速验证）

在每个阶段结束时，可以用以下方式快速验证：

**阶段一结束：** 画布上一个方块跟随键盘移动，FPS显示60
**阶段二结束：** 玩家可以攻击敌人，敌人掉血，体力条消耗恢复正常
**阶段三结束：** 装备长剑vs巨剑伤害不同，升级后属性提升，存档后刷新页面读档成功
**阶段四结束：** 从篝火#1出发走完整个墓穴到达篝火#2，Boss三阶段可体验
**阶段五结束：** 菜单进入游戏→探索→篝火休息→Boss战→死亡→重生，全程有UI和音效

---

*"赞美太阳！" ☀️*

*本文档基于 DARK_SOULS_WEB_PLAN.md 细化，具体实现中可根据实际情况调整。*
