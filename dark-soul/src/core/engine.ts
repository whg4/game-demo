import { InputManager } from './input';
import { Renderer } from './renderer';
import { Camera } from './camera';
import { AssetLoader } from './asset-loader';
import { CollisionSystem } from './collision';
import { AudioManager } from './audio';
import { Entity } from '../entities/entity';
import { Player } from '../entities/player';
import { Enemy } from '../entities/enemy';
import { Bonfire } from '../entities/bonfire';
import { NPC } from '../entities/npc';
import { Portal } from '../entities/portal';
import { HUD } from '../ui/hud';
import { MainMenu } from '../ui/menu';
import { DeathScreen } from '../ui/death-screen';
import { InventoryUI } from '../ui/inventory-ui';
import { InventorySystem } from '../systems/inventory';
import { BonfireUI } from '../ui/bonfire-ui';
import type { TeleportDestination } from '../ui/bonfire-ui';
import type { EquipmentSlots } from '../types';
import { DialogSystem } from '../ui/dialog';
import { PauseMenu } from '../ui/pause-menu';
import { SaveSlotUI } from '../ui/save-slot-ui';
import { Minimap } from '../ui/minimap';
import { ScreenHintSystem } from '../ui/screen-hints';
import { TouchControls } from '../ui/touch-controls';
import { ShopUI } from '../ui/shop-ui';
import { ParticleSystem } from '../effects/particle';
import { DamageNumberSystem } from '../effects/damage-number';
import { ScreenEffects } from '../effects/screen-effects';
import { SaveSystem } from '../systems/save';
import { EquipmentSystem } from '../systems/equipment';
import { RingSystem } from '../systems/rings';
import { QuestSystem } from '../systems/quest';
import { Trap } from '../entities/trap';
import { ItemDrop } from '../entities/item-drop';
import { Lever, Gate } from '../entities/lever';
import { SummonSign } from '../entities/summon';
import type { Level } from '../levels/level';
import type { GameState } from '../types';

/**
 * 游戏引擎核心 - 管理游戏循环、状态机、实体、UI和系统。
 * 使用固定时间步长（60Hz）的物理更新 + 可变帧率的渲染。
 *
 * 状态机：main-menu → save-select → playing ⇄ paused/inventory/bonfire-menu/dialog/death
 */
export class GameEngine {
  /** HTML Canvas 元素 */
  readonly canvas: HTMLCanvasElement;
  /** 渲染器 */
  readonly renderer: Renderer;
  readonly input: InputManager;
  readonly camera: Camera;
  readonly assets: AssetLoader;
  readonly collision: CollisionSystem;
  readonly audio: AudioManager;

  readonly hud: HUD;
  readonly mainMenu: MainMenu;
  readonly deathScreen: DeathScreen;
  readonly inventoryUI: InventoryUI;
  readonly bonfireUI: BonfireUI;
  readonly dialogSystem: DialogSystem;
  readonly pauseMenu: PauseMenu;
  readonly saveSlotUI: SaveSlotUI;
  readonly minimap: Minimap;
  readonly screenHints: ScreenHintSystem;
  readonly touchControls: TouchControls;
  readonly shopUI: ShopUI;
  readonly particles: ParticleSystem;
  readonly damageNumbers: DamageNumberSystem;
  readonly screenEffects: ScreenEffects;
  readonly saveSystem: SaveSystem;
  readonly questSystem: QuestSystem;

  currentLevel: Level | null = null;
  traps: Trap[] = [];

  /** 全局篝火注册表：跨关卡保存已激活篝火 */
  globalBonfires: Map<string, { id: string; name: string; levelId: string; position: { x: number; y: number } }> = new Map();

  gameState: GameState = 'loading';
  entities: Entity[] = [];
  private entitiesToAdd: Entity[] = [];
  private entitiesToRemove: Entity[] = [];

  /** 召唤确认：第一次按E设置，第二次按E确认 */
  private pendingSummon: SummonSign | null = null;

  private lastTimestamp: number = 0;
  private deltaTime: number = 0;
  private fixedTimeStep: number = 1000 / 60;
  private accumulator: number = 0;

  private fps: number = 0;
  private frameCount: number = 0;
  private fpsTimer: number = 0;

  private currentMusicScene: string = '';

  onStartGame: (() => void) | null = null;
  onContinueGame: (() => void) | null = null;
  onLevelTransition: ((levelId: string, spawnPosition?: { x: number; y: number }) => void) | null = null;
  /** 实体更新后的回调（用于物品拾取等外部 hook） */
  onEntityUpdate: ((entities: Entity[], player: Player | null) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new InputManager(canvas);
    this.camera = new Camera(canvas.width, canvas.height);
    this.assets = new AssetLoader();
    this.collision = new CollisionSystem();
    this.audio = new AudioManager();

    this.hud = new HUD();
    this.mainMenu = new MainMenu();
    this.deathScreen = new DeathScreen();
    this.inventoryUI = new InventoryUI();
    this.bonfireUI = new BonfireUI();
    this.dialogSystem = new DialogSystem();
    this.pauseMenu = new PauseMenu();
    this.saveSystem = new SaveSystem();
    this.questSystem = new QuestSystem();
    this.saveSlotUI = new SaveSlotUI(this.saveSystem);
    this.minimap = new Minimap();
    this.screenHints = new ScreenHintSystem();
    this.touchControls = new TouchControls(canvas);
    this.shopUI = new ShopUI();
    this.particles = new ParticleSystem();
    this.damageNumbers = new DamageNumberSystem();
    this.screenEffects = new ScreenEffects();

    this.mainMenu.onStartGame = () => this.onStartGame?.();
    this.mainMenu.onContinueGame = () => this.onContinueGame?.();
    this.mainMenu.onOpenSaveSlots = (mode) => {
      this.saveSlotUI.open(mode);
      this.gameState = 'save-select';
    };

    this.saveSlotUI.onSelect = (slot) => {
      this.saveSlotUI.close();
      if (this.saveSlotUI.getMode() === 'load') {
        const data = this.saveSystem.load(slot);
        if (data) {
          this.onContinueGame?.();
        } else {
          this.onStartGame?.();
        }
      }
    };
    this.saveSlotUI.onCancel = () => {
      this.gameState = 'main-menu';
    };

    this.pauseMenu.onResume = () => {
      this.pauseMenu.close();
      this.gameState = 'playing';
    };
    this.pauseMenu.onReturnToMenu = () => {
      this.pauseMenu.close();
      this.entities.length = 0;
      this.traps.length = 0;
      this.gameState = 'main-menu';
    };

    // 背包UI回调
    this.inventoryUI.onItemUsed = (itemId) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      const invIdx = player.inventory.findIndex(i => i.itemId === itemId);
      if (invIdx !== -1) {
        const success = InventorySystem.useItem(player, invIdx);
        if (success) {
          this.particles.emitHealEffect(player.position);
          this.screenHints.show('已使用物品', '#44cc44');
        } else {
          this.screenHints.show('无法使用', '#cc4444');
        }
      }
    };
    this.inventoryUI.onItemDiscarded = (itemId) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      const success = InventorySystem.removeItem(player.inventory, itemId, 1);
      if (success) {
        this.screenHints.show('已丢弃物品', '#888');
      }
    };
    this.inventoryUI.onUnequipped = (slot: keyof EquipmentSlots) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      if (slot === 'weapon1' && !player.equipment.weapon2) {
        this.screenHints.show('至少保留一把武器', '#cc4444');
        return;
      }
      // 戒指槽位使用 RingSystem
      if (slot === 'ring1' || slot === 'ring2') {
        RingSystem.unequipRing(player, slot);
      } else {
        EquipmentSystem.unequip(player, slot);
      }
      this.screenHints.show('已卸下装备', '#888');
    };
    this.inventoryUI.onWeaponEquipped = (weaponId, slot) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      const success = EquipmentSystem.equipWeapon(player, weaponId, slot);
      if (success) {
        this.screenHints.show('已装备武器', '#4488cc');
      } else {
        this.screenHints.show('装备重量超限', '#cc4444');
      }
    };
    this.inventoryUI.onArmorEquipped = (armorId) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      const success = EquipmentSystem.equipArmor(player, armorId);
      if (success) {
        this.screenHints.show('已装备防具', '#4488cc');
      } else {
        this.screenHints.show('装备重量超限', '#cc4444');
      }
    };
    this.inventoryUI.onRingEquipped = (ringId, slot) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      RingSystem.equipRing(player, ringId, slot);
      this.screenHints.show('已装备戒指', '#cc88ff');
    };

    // 商店回调
    this.shopUI.onItemPurchased = (itemId, price) => {
      const player = this.getPlayer() as Player | null;
      if (!player) return;
      if (player.stats.heldSouls < price) {
        this.screenHints.show('灵魂不足', '#cc4444');
        return;
      }
      player.stats.heldSouls -= price;
      InventorySystem.addItem(player.inventory, itemId);
      this.audio.playSFX('pickup');
      this.screenHints.show('已购买物品', '#ffcc44');
    };
  }

  /** 处理对话选择支中的 action: 前缀动作 */
  private handleDialogAction(action: string): void {
    const player = this.getPlayer() as Player | null;
    if (action === 'open-shop') {
      this.dialogSystem.close();
      if (player) {
        this.shopUI.open(player);
        this.gameState = 'shop';
      }
    }
  }

  async init(): Promise<void> {
    this.assets.onProgress = (loaded, total) => {
      console.log(`Loading: ${Math.round((loaded / total) * 100)}%`);
    };
    this.gameState = 'main-menu';
  }

  start(): void {
    this.lastTimestamp = performance.now();
    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private gameLoop(timestamp: number): void {
    const delta = timestamp - this.lastTimestamp;
    this.lastTimestamp = timestamp;

    this.deltaTime = Math.min(delta, 100);
    this.accumulator += this.deltaTime;

    this.frameCount++;
    this.fpsTimer += delta;
    if (this.fpsTimer >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.fpsTimer -= 1000;
    }

    if (this.gameState !== 'paused') {
      while (this.accumulator >= this.fixedTimeStep) {
        this.fixedUpdate(this.fixedTimeStep);
        this.accumulator -= this.fixedTimeStep;
      }
      this.update(this.deltaTime);
    }

    this.render();
    this.input.lateUpdate();
    this.flushEntityQueues();

    requestAnimationFrame(this.gameLoop.bind(this));
  }

  private fixedUpdate(dt: number): void {
    if (this.gameState !== 'playing') return;
    const activeEntities = this.entities.filter((e) => e.active);
    this.collision.check(activeEntities);
  }

  private update(dt: number): void {
    const player = this.getPlayer() as Player | null;

    // 背景音乐场景管理
    this.updateMusic();

    switch (this.gameState) {
      case 'main-menu':
        this.mainMenu.update(dt, this.input);
        break;

      case 'save-select':
        this.saveSlotUI.update(this.input);
        break;

      case 'playing':
        // ESC暂停
        if (this.input.isKeyPressed('Escape')) {
          this.gameState = 'paused';
          this.pauseMenu.open();
          break;
        }
        this.updatePlaying(dt, player);
        this.screenHints.update(dt);
        break;

      case 'paused':
        this.pauseMenu.update(this.input);
        break;

      case 'inventory':
        if (player) this.inventoryUI.update(this.input, player);
        if (!this.inventoryUI.isActive) this.gameState = 'playing';
        break;

      case 'bonfire-menu':
        if (player) this.bonfireUI.update(this.input, player);
        if (!this.bonfireUI.isActive) this.gameState = 'playing';
        break;

      case 'shop':
        if (player) this.shopUI.update(this.input, player);
        if (!this.shopUI.isActive) this.gameState = 'playing';
        break;

      case 'dialog':
        this.dialogSystem.update(dt);
        // 选择支导航
        if (this.input.isKeyPressed('ArrowUp') || this.input.isKeyPressed('KeyW')) {
          this.dialogSystem.selectChoice(this.dialogSystem.selectedChoice - 1);
        }
        if (this.input.isKeyPressed('ArrowDown') || this.input.isKeyPressed('KeyS')) {
          this.dialogSystem.selectChoice(this.dialogSystem.selectedChoice + 1);
        }
        if (this.input.isKeyPressed('Space') || this.input.isKeyPressed('Enter')) {
          const line = this.dialogSystem.currentLine;
          if (line?.choices && line.choices.length > 0 && this.dialogSystem.isLineTextComplete) {
            const nextId = this.dialogSystem.confirmChoice();
            if (nextId?.startsWith('action:')) {
              this.handleDialogAction(nextId.substring(7));
            } else if (nextId) {
              this.dialogSystem.startDialog(nextId);
            }
          } else {
            this.dialogSystem.advance();
          }
        }
        if (!this.dialogSystem.isActive) this.gameState = 'playing';
        break;

      case 'death':
        this.deathScreen.update(dt);
        break;
    }
  }

  private updatePlaying(dt: number, player: Player | null): void {
    for (const entity of this.entities) {
      if (entity.active) entity.update(dt);
    }

    // 外部 hook（物品拾取等）
    this.onEntityUpdate?.(this.entities, player);

    // 敌人接触伤害
    if (player) {
      for (const entity of this.entities) {
        if (entity instanceof Enemy && entity.active && !entity.isDead()) {
          entity.checkContactDamage(player, dt);
        }
      }
    }

    // NPC接近检测与互动
    for (const entity of this.entities) {
      if (entity instanceof NPC && entity.active && player) {
        entity.checkPlayerProximity(player);
        if ((this.input.isKeyPressed('KeyE') || this.touchControls.interactPressed) && entity.canInteract(player)) {
          if (this.touchControls.interactPressed) this.touchControls.interactPressed = false;
          this.dialogSystem.startDialog(entity.dialogId);
          this.gameState = 'dialog';
          break;
        }
      }
    }

    // 传送门互动
    for (const entity of this.entities) {
      if (entity instanceof Portal && entity.active && player) {
        entity.checkPlayerProximity(player);
        if (this.input.isKeyPressed('KeyE') && entity.canInteract(player)) {
          this.onLevelTransition?.(entity.targetLevelId);
          break;
        }
      }
    }

    // 拉杆互动
    if (player && this.input.isKeyPressed('KeyE') && this.gameState === 'playing') {
      for (const entity of this.entities) {
        if (entity instanceof Lever && entity.active && !entity.isActivated) {
          if (entity.checkPlayerProximity(player)) {
            entity.activate(this);
            break;
          }
        }
      }
    }

    // 拉杆接近提示
    if (player && this.gameState === 'playing') {
      for (const entity of this.entities) {
        if (entity instanceof Lever && entity.active && !entity.isActivated) {
          if (entity.checkPlayerProximity(player)) {
            this.screenHints.show('按 E 拉动机关', '#ffcc44');
            break;
          }
        }
      }
    }

    // 召唤符互动（仅人形态）— 需要两次确认
    if (player && player.isHuman && this.input.isKeyPressed('KeyE') && this.gameState === 'playing') {
      // 第二次按 E：确认召唤
      if (this.pendingSummon && this.pendingSummon.active && !this.pendingSummon.isUsed) {
        if (this.pendingSummon.checkPlayerProximity(player)) {
          this.pendingSummon.summon(this, player);
          this.pendingSummon = null;
        } else {
          this.pendingSummon = null;
        }
      } else {
        // 第一次按 E：设置待确认
        this.pendingSummon = null;
        for (const entity of this.entities) {
          if (entity instanceof SummonSign && entity.active && !entity.isUsed) {
            if (entity.checkPlayerProximity(player)) {
              this.pendingSummon = entity;
              this.screenHints.show('再次按 E 确认召唤白灵', '#aaccff');
              break;
            }
          }
        }
      }
    }

    // 召唤符接近提示（仅人形态）
    if (player && player.isHuman && this.gameState === 'playing') {
      // 如果有待确认的召唤且玩家走远，清除
      if (this.pendingSummon && !this.pendingSummon.checkPlayerProximity(player)) {
        this.pendingSummon = null;
      }
      for (const entity of this.entities) {
        if (entity instanceof SummonSign && entity.active && !entity.isUsed) {
          if (entity.checkPlayerProximity(player)) {
            if (this.pendingSummon === entity) {
              this.screenHints.show('按 E 确认召唤', '#aaccff');
            } else {
              this.screenHints.show('按 E 召唤白灵', '#aaccff');
            }
            break;
          }
        }
      }
    }

    // 篝火接近检测
    for (const entity of this.entities) {
      if (entity instanceof Bonfire && entity.active && player) {
        entity.checkPlayerProximity(player);
      }
    }

    // 篝火互动
    if (player && this.input.isKeyPressed('KeyE') && this.gameState === 'playing') {
      for (const entity of this.entities) {
        if (entity instanceof Bonfire && entity.active) {
          if (entity.distanceTo(player) < entity.interactRange) {
            entity.interact(player, this);

            // 注册到全局篝火表
            this.globalBonfires.set(entity.bonfireId, {
              id: entity.bonfireId,
              name: entity.name,
              levelId: this.currentLevelId,
              position: { x: entity.position.x, y: entity.position.y },
            });

            this.saveSystem.autoSave(this);
            this.screenHints.show('篝火已点燃，进度已保存', '#ff8844');
            this.gameState = 'bonfire-menu';
            this.bonfireUI.open();

            // 设置传送目的地列表
            const bonfireList = this.collectActivatedBonfires();
            this.bonfireUI.setBonfires(bonfireList);

            this.bonfireUI.onRest = () => {
              entity.rest(player, this);
              this.saveSystem.autoSave(this);
              this.screenHints.show('已休息，HP和体力已恢复', '#44cc44');
            };
            this.bonfireUI.onTeleport = (dest) => {
              this.saveSystem.autoSave(this);
              // 查找目标篝火位置
              const destBonfire = this.globalBonfires.get(dest.id);
              this.onLevelTransition?.(dest.levelId, destBonfire?.position);
            };
            break;
          }
        }
      }
    }

    // 血迹拾取
    if (player && this.input.isKeyPressed('KeyE') && player.bloodstain) {
      if (this.dist(player.position, player.bloodstain.position) < 40) {
        const souls = player.bloodstain.souls;
        player.collectBloodstain();
        this.particles.emitSoulOrb(player.position);
        this.screenHints.show(`拾取了 ${souls} 灵魂`, '#dda520');
      }
    }

    // 打开背包
    if (this.input.isKeyPressed('KeyI') && player) {
      this.gameState = 'inventory';
      this.inventoryUI.open();
    }

    // 武器切换
    if (player && this.input.isKeyPressed('Tab')) {
      if (player.equipment.weapon2) {
        EquipmentSystem.switchWeaponSlot(player);
        const weapon = EquipmentSystem.getCurrentWeapon(player);
        this.screenHints.show(`切换武器: ${weapon?.name ?? '空'}`, '#aabbcc');
      }
    }

    // 关卡更新
    this.currentLevel?.update(dt);

    // 陷阱更新
    for (const trap of this.traps) {
      trap.update(dt, this);
    }

    this.particles.update(dt);
    this.damageNumbers.update(dt);
    this.screenEffects.update(dt);
    this.camera.update(dt);

    if (player) {
      const boss = this.entities.find(
        (e) => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
      ) as Enemy | undefined;
      this.hud.update(dt, player, boss);
    }

    // 玩家死亡检测
    if (player && player.isDead() && !this.deathScreen.active) {
      this.gameState = 'death';
      this.deathScreen.trigger(() => this.handleRespawn());
    }
  }

  private render(): void {
    const { ctx } = this.renderer;
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.renderer.clear('#111');

    switch (this.gameState) {
      case 'main-menu':
        this.mainMenu.render(ctx, w, h);
        break;

      case 'save-select':
        this.mainMenu.render(ctx, w, h);
        this.saveSlotUI.render(ctx, w, h);
        break;

      case 'playing':
      case 'inventory':
      case 'bonfire-menu':
      case 'death':
      case 'dialog':
      case 'paused':
        this.renderGameplay(ctx, w, h);
        break;
    }

    // FPS
    this.renderer.drawText(`FPS: ${this.fps}`, 10, 10, {
      font: '14px monospace',
      color: '#0f0',
    });
  }

  private renderGameplay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    // 关卡瓦片
    this.currentLevel?.render(ctx, this.camera);

    // 实体
    for (const entity of this.entities) {
      entity.render(ctx, this.camera);
    }

    // 陷阱
    for (const trap of this.traps) {
      trap.render(ctx, this.camera);
    }

    // 光照
    this.currentLevel?.renderLighting(ctx, this.camera, w, h);

    // 效果
    this.particles.render(ctx, this.camera);
    this.damageNumbers.render(ctx, this.camera);

    // HUD
    const player = this.getPlayer() as Player | null;

    // 低HP警告
    if (player && player.hp < player.maxHP * 0.25) {
      this.screenEffects.setLowHPWarning(true);
    } else {
      this.screenEffects.setLowHPWarning(false);
    }
    this.screenEffects.render(ctx, w, h);

    if (player && this.gameState !== 'paused') {
      const boss = this.entities.find(
        (e) => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
      ) as Enemy | undefined;
      this.hud.render(ctx, player, boss);

      // 血迹提示
      if (player.bloodstain && this.gameState === 'playing') {
        const screen = this.camera.worldToScreen(player.bloodstain.position);
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#cc6644';
        ctx.fillText('按 E 拾取灵魂', screen.x, screen.y + 20);
        ctx.textAlign = 'left';
      }
    }

    // 屏幕提示
    if (this.gameState === 'playing') {
      this.screenHints.render(ctx, w);
    }

    // 小地图
    if (this.gameState === 'playing' || this.gameState === 'inventory' || this.gameState === 'dialog') {
      this.minimap.render(ctx, w, this.currentLevel?.tilemap ?? null, this.entities, player);
    }

    // UI覆盖
    if (this.gameState === 'inventory' && player) {
      this.inventoryUI.render(ctx, w, h, player);
    }
    if (this.gameState === 'bonfire-menu' && player) {
      this.bonfireUI.render(ctx, w, h, player);
    }
    if (this.gameState === 'shop' && player) {
      this.shopUI.render(ctx, w, h, player);
    }
    if (this.dialogSystem.isActive) {
      this.dialogSystem.render(ctx, w, h);
    }
    if (this.deathScreen.active) {
      this.deathScreen.render(ctx, w, h);
    }
    if (this.pauseMenu.isActive) {
      this.pauseMenu.render(ctx, w, h);
    }

    // 移动端触屏控件
    if (this.gameState === 'playing') {
      this.touchControls.render(ctx);
    }
  }

  private handleRespawn(): void {
    const player = this.getPlayer() as Player | null;
    if (player) {
      player.bloodstain = null;
      player.respawn();
      this.gameState = 'playing';
      this.particles.clear();
      this.damageNumbers.clear();
      this.currentLevel?.reset();
    }
  }

  private dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }

  // ── 实体管理 ──

  /** 添加实体到世界（延迟到帧末生效） */
  addEntity(entity: Entity): void {
    entity.engine = this;
    this.entitiesToAdd.push(entity);
  }

  removeEntity(entity: Entity): void {
    this.entitiesToRemove.push(entity);
  }

  private flushEntityQueues(): void {
    for (const entity of this.entitiesToAdd) {
      this.entities.push(entity);
    }
    this.entitiesToAdd.length = 0;

    for (const entity of this.entitiesToRemove) {
      const idx = this.entities.indexOf(entity);
      if (idx !== -1) this.entities.splice(idx, 1);
    }
    this.entitiesToRemove.length = 0;
  }

  getEntitiesByType<T extends Entity>(type: new (...args: any[]) => T): T[] {
    return this.entities.filter((e): e is T => e instanceof type && e.active);
  }

  /** 获取玩家实体 */
  getPlayer(): Entity | null {
    return this.entities.find((e) => e.collisionLayer === 'player') ?? null;
  }

  setState(state: GameState): void {
    this.gameState = state;
  }

  getFPS(): number {
    return this.fps;
  }

  getDeltaTime(): number {
    return this.deltaTime;
  }

  get currentLevelId(): string {
    return this.currentLevel?.id ?? 'level-01';
  }

  private collectActivatedBonfires(): TeleportDestination[] {
    // 从全局注册表收集所有已激活篝火
    const result: TeleportDestination[] = [];
    for (const bonfire of this.globalBonfires.values()) {
      result.push({
        id: bonfire.id,
        name: bonfire.name,
        levelId: bonfire.levelId,
      });
    }
    // 也添加当前关卡中已激活但未注册的篝火
    for (const entity of this.entities) {
      if (entity instanceof Bonfire && entity.isActivated) {
        if (!this.globalBonfires.has(entity.bonfireId)) {
          result.push({
            id: entity.bonfireId,
            name: entity.name,
            levelId: this.currentLevelId,
          });
        }
      }
    }
    return result;
  }

  private updateMusic(): void {
    let targetScene = '';

    switch (this.gameState) {
      case 'main-menu':
      case 'save-select':
        targetScene = 'menu';
        break;
      case 'bonfire-menu':
        targetScene = 'bonfire';
        break;
      case 'death':
        targetScene = 'death';
        break;
      case 'playing':
      case 'inventory':
      case 'dialog':
      case 'paused':
        // 根据关卡和Boss状态决定音乐
        if (this.currentLevel) {
          const hasActiveBoss = this.entities.some(
            (e) => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
          );
          if (hasActiveBoss) {
            targetScene = 'boss';
          } else {
            // 检测附近是否有战斗中的敌人
            const player = this.getPlayer();
            const inCombat = player && this.entities.some(
              (e) => e instanceof Enemy && e.active && !e.isDead() &&
                (e as Enemy).aiState === 'combat' && e.distanceTo(player) < 300
            );
            targetScene = inCombat ? 'combat' : this.currentLevel.id;
          }
        }
        break;
    }

    if (targetScene && targetScene !== this.currentMusicScene) {
      this.currentMusicScene = targetScene;
      this.audio.crossfadeMusic(targetScene, 800);
    }
  }

  /**
   * 设置当前关卡并重置音乐场景
   * @param level - 关卡实例
   */
  setLevel(level: Level): void {
    this.currentLevel = level;
    this.currentMusicScene = ''; // 重置音乐场景，触发切换
  }
}
