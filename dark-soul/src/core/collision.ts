import type { Entity } from '../entities/entity';
import type { CollisionLayer } from '../types';
import { rectOverlaps } from '../utils/math';

// 碰撞矩阵：定义哪些层之间需要检测碰撞
const COLLISION_MATRIX: Record<CollisionLayer, CollisionLayer[]> = {
  player: ['wall', 'item', 'trigger', 'enemy'],
  enemy: ['wall', 'player'],
  'player-attack': ['enemy'],
  'enemy-attack': ['player'],
  wall: ['player', 'enemy'],
  item: ['player'],
  trigger: ['player'],
};

// 空间分区网格大小
const CELL_SIZE = 128;

/** 碰撞系统 — 空间分区宽相位 + AABB 窄相位，基于碰撞层矩阵过滤 */
export class CollisionSystem {
  // 空间分区网格
  private grid: Map<string, Entity[]> = new Map();

  check(entities: Entity[]): void {
    // 构建空间分区网格
    this.grid.clear();
    for (const entity of entities) {
      if (!entity.active) continue;
      const cx = Math.floor(entity.position.x / CELL_SIZE);
      const cy = Math.floor(entity.position.y / CELL_SIZE);
      const key = `${cx},${cy}`;
      let cell = this.grid.get(key);
      if (!cell) {
        cell = [];
        this.grid.set(key, cell);
      }
      cell.push(entity);
    }

    // 已检测过的实体对（避免重复）
    const checked = new Set<string>();

    // 遍历每个格子，只检测相邻格子的碰撞
    for (const [key, cell] of this.grid) {
      const [cx, cy] = key.split(',').map(Number);

      // 检测当前格子和8个相邻格子
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const neighborKey = `${cx + dx},${cy + dy}`;
          const neighbor = this.grid.get(neighborKey);
          if (!neighbor) continue;

          // 当前格子 vs 邻居格子
          for (const a of cell) {
            for (const b of neighbor) {
              if (a === b) continue;
              if (!a.active || !b.active) continue;

              // 生成唯一的实体对ID
              const pairId = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
              if (checked.has(pairId)) continue;
              checked.add(pairId);

              if (!this.shouldCheck(a.collisionLayer, b.collisionLayer)) continue;

              const boundsA = a.getWorldBounds();
              const boundsB = b.getWorldBounds();

              if (rectOverlaps(boundsA, boundsB)) {
                a.onCollision?.(b);
                b.onCollision?.(a);
                this.resolveCollision(a, b);
              }
            }
          }
        }
      }
    }
  }

  private shouldCheck(layerA: CollisionLayer, layerB: CollisionLayer): boolean {
    const allowed = COLLISION_MATRIX[layerA];
    return allowed ? allowed.includes(layerB) : false;
  }

  private resolveCollision(a: Entity, b: Entity): void {
    // 实体之间的碰撞解析
    // 位置推挤（墙壁碰撞等）由各实体自行处理
    // 这里只做伤害触发等逻辑分发
  }
}
