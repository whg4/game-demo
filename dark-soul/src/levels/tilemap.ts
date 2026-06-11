import type { Vector2, Rect } from '../types';
import type { Camera } from '../core/camera';
import { ArtGenerator } from '../effects/art-generator';

interface TileLayer {
  name: string;
  data: number[];
  width: number;
  height: number;
  collision: boolean;
  visible: boolean;
}

interface MapObject {
  id: string;
  type: string;
  position: Vector2;
  width: number;
  height: number;
  properties: Record<string, any>;
}

/** 瓦片地图 — 多层渲染、碰撞层、对象层（篝火/敌人/陷阱等） */
export class Tilemap {
  layers: TileLayer[];
  objects: MapObject[];
  tilesetImage: HTMLImageElement | null = null;
  tileWidth: number;
  tileHeight: number;
  width: number;
  height: number;
  columns: number;

  // 预渲染缓存
  private cachedCanvas: OffscreenCanvas | null = null;
  private cacheDirty: boolean = true;

  constructor(
    width: number,
    height: number,
    tileWidth: number,
    tileHeight: number,
    layers: TileLayer[],
    objects: MapObject[] = []
  ) {
    this.width = width;
    this.height = height;
    this.tileWidth = tileWidth;
    this.tileHeight = tileHeight;
    this.layers = layers;
    this.objects = objects;
    this.columns = 0;
  }

  // 从简单2D数组创建瓦片地图
  static fromArray(
    data: number[][],
    tileWidth: number,
    tileHeight: number,
    collisionIndices: number[] = [1]
  ): Tilemap {
    const height = data.length;
    const width = data[0]?.length ?? 0;
    const flatData = data.flat();

    const renderLayer: TileLayer = {
      name: 'ground',
      data: flatData,
      width,
      height,
      collision: false,
      visible: true,
    };

    const collisionLayer: TileLayer = {
      name: 'collision',
      data: flatData.map((t) => (collisionIndices.includes(t) ? t : -1)),
      width,
      height,
      collision: true,
      visible: false,
    };

    return new Tilemap(
      width * tileWidth,
      height * tileHeight,
      tileWidth,
      tileHeight,
      [renderLayer, collisionLayer]
    );
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    for (const layer of this.layers) {
      if (!layer.visible) continue;

      // 使用预渲染缓存（仅对无精灵图的地面层生效）
      if (!this.tilesetImage && !layer.collision) {
        if (this.cacheDirty || !this.cachedCanvas) {
          this.buildCache(layer);
          this.cacheDirty = false;
        }
        // 从缓存中裁剪可见区域
        const sx = Math.max(0, Math.floor(camera.position.x));
        const sy = Math.max(0, Math.floor(camera.position.y));
        const sw = Math.min(this.width - sx, camera.viewportWidth + this.tileWidth);
        const sh = Math.min(this.height - sy, camera.viewportHeight + this.tileHeight);
        ctx.drawImage(
          this.cachedCanvas!,
          sx, sy, sw, sh,
          sx - camera.position.x, sy - camera.position.y, sw, sh
        );
      } else {
        this.renderLayer(ctx, camera, layer);
      }
    }
  }

  /** 预渲染整个瓦片层到 OffscreenCanvas */
  private buildCache(layer: TileLayer): void {
    const canvas = new OffscreenCanvas(this.width, this.height);
    const ctx = canvas.getContext('2d')!;

    for (let row = 0; row < layer.height; row++) {
      for (let col = 0; col < layer.width; col++) {
        const tileId = layer.data[row * layer.width + col];
        if (tileId < 0) continue;

        ArtGenerator.drawTile(
          ctx as unknown as CanvasRenderingContext2D,
          col * this.tileWidth,
          row * this.tileHeight,
          tileId,
          this.tileWidth
        );
      }
    }
    this.cachedCanvas = canvas;
  }

  private renderLayer(ctx: CanvasRenderingContext2D, camera: Camera, layer: TileLayer): void {
    const startCol = Math.max(0, Math.floor(camera.position.x / this.tileWidth));
    const endCol = Math.min(layer.width, Math.ceil((camera.position.x + camera.viewportWidth) / this.tileWidth) + 1);
    const startRow = Math.max(0, Math.floor(camera.position.y / this.tileHeight));
    const endRow = Math.min(layer.height, Math.ceil((camera.position.y + camera.viewportHeight) / this.tileHeight) + 1);

    for (let row = startRow; row < endRow; row++) {
      for (let col = startCol; col < endCol; col++) {
        const tileId = layer.data[row * layer.width + col];
        if (tileId < 0) continue;

        const screenX = col * this.tileWidth - camera.position.x;
        const screenY = row * this.tileHeight - camera.position.y;

        if (this.tilesetImage && this.columns > 0) {
          const srcCol = tileId % this.columns;
          const srcRow = Math.floor(tileId / this.columns);
          ctx.drawImage(
            this.tilesetImage,
            srcCol * this.tileWidth, srcRow * this.tileHeight,
            this.tileWidth, this.tileHeight,
            screenX, screenY,
            this.tileWidth, this.tileHeight
          );
        } else {
          // 程序化像素瓦片
          ArtGenerator.drawTile(ctx, screenX, screenY, tileId, this.tileWidth);
        }
      }
    }
  }

  getCollisionRects(): Rect[] {
    const rects: Rect[] = [];
    const layer = this.layers.find((l) => l.collision);
    if (!layer) return rects;

    for (let row = 0; row < layer.height; row++) {
      for (let col = 0; col < layer.width; col++) {
        const tileId = layer.data[row * layer.width + col];
        if (tileId >= 0) {
          rects.push({
            x: col * this.tileWidth,
            y: row * this.tileHeight,
            width: this.tileWidth,
            height: this.tileHeight,
          });
        }
      }
    }
    return rects;
  }

  getObjectsByType(type: string): MapObject[] {
    return this.objects.filter((o) => o.type === type);
  }

  getSpawnPoint(): Vector2 {
    const spawn = this.objects.find((o) => o.type === 'spawn');
    return spawn?.position ?? { x: 64, y: 64 };
  }

  private getTileColor(id: number): string {
    const colors: Record<number, string> = {
      0: '#2a2a2a', // 地板 - 深灰石砖
      1: '#4a3a2a', // 墙壁 - 棕色
      2: '#3a3a3a', // 石地板
      3: '#1a1a1a', // 深坑
      4: '#554433', // 木板
      5: '#665544', // 浅木板
    };
    return colors[id] ?? '#333';
  }
}
