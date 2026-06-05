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

export class CollisionSystem {
  check(entities: Entity[]): void {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];

        if (!a.active || !b.active) continue;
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
