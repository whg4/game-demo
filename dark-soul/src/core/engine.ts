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
import { HUD } from '../ui/hud';
import { DeathScreen } from '../ui/death-screen';
import { ParticleSystem } from '../effects/particle';
import { DamageNumberSystem } from '../effects/damage-number';
import { SaveSystem } from '../systems/save';
import type { GameState } from '../types';

export class GameEngine {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: Renderer;
  readonly input: InputManager;
  readonly camera: Camera;
  readonly assets: AssetLoader;
  readonly collision: CollisionSystem;
  readonly audio: AudioManager;

  readonly hud: HUD;
  readonly deathScreen: DeathScreen;
  readonly particles: ParticleSystem;
  readonly damageNumbers: DamageNumberSystem;
  readonly saveSystem: SaveSystem;

  gameState: GameState = 'loading';
  entities: Entity[] = [];
  private entitiesToAdd: Entity[] = [];
  private entitiesToRemove: Entity[] = [];

  private lastTimestamp: number = 0;
  private deltaTime: number = 0;
  private fixedTimeStep: number = 1000 / 60;
  private accumulator: number = 0;

  private fps: number = 0;
  private frameCount: number = 0;
  private fpsTimer: number = 0;

  isPaused: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new InputManager(canvas);
    this.camera = new Camera(canvas.width, canvas.height);
    this.assets = new AssetLoader();
    this.collision = new CollisionSystem();
    this.audio = new AudioManager();

    this.hud = new HUD();
    this.deathScreen = new DeathScreen();
    this.particles = new ParticleSystem();
    this.damageNumbers = new DamageNumberSystem();
    this.saveSystem = new SaveSystem();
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

    if (!this.isPaused) {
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
    const activeEntities = this.entities.filter((e) => e.active);
    this.collision.check(activeEntities);
  }

  private update(dt: number): void {
    const player = this.getPlayer() as Player | null;

    // 更新实体
    for (const entity of this.entities) {
      if (entity.active) {
        entity.update(dt);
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
            this.saveSystem.autoSave(this);
            break;
          }
        }
      }
    }

    // 血迹拾取
    if (player && this.input.isKeyPressed('KeyE') && player.bloodstain) {
      if (this.distance(player.position, player.bloodstain.position) < 40) {
        player.collectBloodstain();
        this.particles.emitSoulOrb(player.position);
      }
    }

    // 武器切换
    if (player && this.input.isKeyPressed('Tab')) {
      // 后续集成装备系统切换
    }

    this.particles.update(dt);
    this.damageNumbers.update(dt);
    this.camera.update(dt);

    if (player) {
      const boss = this.entities.find(
        (e) => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
      ) as Enemy | undefined;
      this.hud.update(dt, player, boss);
    }

    this.deathScreen.update(dt);

    if (player && player.isDead() && !this.deathScreen.active && this.gameState === 'playing') {
      this.gameState = 'death';
      this.deathScreen.trigger(() => {
        this.handleRespawn();
      });
    }
  }

  private render(): void {
    const { ctx } = this.renderer;

    this.renderer.clear('#111');

    for (const entity of this.entities) {
      entity.render(ctx, this.camera);
    }

    this.particles.render(ctx, this.camera);
    this.damageNumbers.render(ctx, this.camera);

    const player = this.getPlayer() as Player | null;
    if (player && this.gameState === 'playing') {
      const boss = this.entities.find(
        (e) => e instanceof Enemy && e.active && !e.isDead() && (e as Enemy).enemyData.category === 'boss'
      ) as Enemy | undefined;
      this.hud.render(ctx, player, boss);

      // 血迹提示
      if (player.bloodstain) {
        const screen = this.camera.worldToScreen(player.bloodstain.position);
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#cc6644';
        ctx.fillText('按 E 拾取灵魂', screen.x, screen.y + 20);
        ctx.textAlign = 'left';
      }
    }

    if (this.deathScreen.active) {
      this.deathScreen.render(ctx, this.canvas.width, this.canvas.height);
    }

    this.renderer.drawText(`FPS: ${this.fps}`, 10, 10, {
      font: '14px monospace',
      color: '#0f0',
    });
  }

  private handleRespawn(): void {
    const player = this.getPlayer() as Player | null;
    if (player) {
      player.bloodstain = null;
      player.respawn();
      this.gameState = 'playing';
      this.particles.clear();
      this.damageNumbers.clear();

      for (const entity of this.entities) {
        if (entity instanceof Enemy && entity.isDead()) {
          entity.hp = entity.maxHP;
          entity.active = true;
          entity.state = 'idle';
          entity.aiState = 'patrol';
        }
      }
    }
  }

  private distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }

  // ── 实体管理 ──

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
}
