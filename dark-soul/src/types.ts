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
  | 'save-select'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'bonfire-menu'
  | 'dialog'
  | 'shop'
  | 'death'
  | 'loading';

// ── 角色属性 ──
export interface PlayerStats {
  level: number;
  souls: number;
  heldSouls: number;
  vitality: number;
  endurance: number;
  strength: number;
  dexterity: number;
  intelligence: number;
  faith: number;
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
  staminaCost: number;
  attackSpeed: number;
  range: number;
  comboLength: number;
  description: string;
  price?: number;
}

// ── 防具数据结构 ──
export interface ArmorData {
  id: string;
  name: string;
  type: ArmorType;
  slot: 'helmet' | 'chest' | 'gloves' | 'boots';
  defense: number;
  weight: number;
  magicResist: number;
  fireResist: number;
  description: string;
  price?: number;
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
  price?: number;
}

// ── 戒指数据结构 ──
export interface RingData {
  id: string;
  name: string;
  description: string;
  bonus: Partial<Pick<PlayerStats, 'maxHP' | 'maxStamina' | 'maxEquipLoad' | 'strength' | 'dexterity' | 'intelligence' | 'faith'>> & {
    defense?: number;
    staminaRecovery?: number;
    soulBonus?: number;
  };
  price?: number;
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
    weaponReinforceLevels?: Record<string, number>;
    humanity?: number;
    isHuman?: boolean;
  };
  bonfires: Array<{ id: string; name: string; levelId: string; position?: { x: number; y: number } }>;
  defeatedEnemies: string[];
  openedChests: string[];
  unlockedShortcuts: string[];
  revealedWalls?: string[];
  usedSummons?: string[];
  bloodstain: {
    position: Vector2;
    souls: number;
    levelId: string;
  } | null;
}
