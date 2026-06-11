import { Tilemap } from './tilemap';
import type { GameEngine } from '../core/engine';
import type { Camera } from '../core/camera';
import type { Entity } from '../entities/entity';

/** 关卡基类 — 管理地图、实体列表、加载/卸载/更新/渲染 */
export abstract class Level {
  id: string;
  name: string;
  tilemap: Tilemap | null = null;
  entities: Entity[] = [];
  spawnPoint: { x: number; y: number } = { x: 64, y: 64 };

  ambientLight: number = 0.3;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
  }

  async load(engine: GameEngine): Promise<void> {
    // 子类实现具体加载逻辑
  }

  reset(): void {
    for (const entity of this.entities) {
      if (entity.isDead()) {
        entity.hp = entity.maxHP;
        entity.active = true;
        entity.state = 'idle';
      }
    }
  }

  update(deltaTime: number): void {
    // 子类可覆写
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    this.tilemap?.render(ctx, camera);
  }

  renderLighting(ctx: CanvasRenderingContext2D, camera: Camera, width: number, height: number): void {
    // 暗色遮罩
    ctx.fillStyle = `rgba(0, 0, 0, ${1 - this.ambientLight})`;
    ctx.fillRect(0, 0, width, height);
  }
}
