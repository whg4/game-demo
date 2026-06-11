import type { Tilemap } from '../levels/tilemap';
import type { Entity } from '../entities/entity';
import type { Player } from '../entities/player';
import { Enemy } from '../entities/enemy';
import { Bonfire } from '../entities/bonfire';

/** 小地图 — 右上角显示地图轮廓 + 玩家/敌人/篝火标记 */
export class Minimap {
  private width: number = 150;
  private height: number = 120;
  private margin: number = 10;
  private scale: number = 2;

  render(
    ctx: CanvasRenderingContext2D,
    screenWidth: number,
    tilemap: Tilemap | null,
    entities: Entity[],
    player: Player | null
  ): void {
    if (!tilemap || !player) return;

    const x = screenWidth - this.width - this.margin;
    const y = this.margin;

    // 背景
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x - 2, y - 2, this.width + 4, this.height + 4);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 2, y - 2, this.width + 4, this.height + 4);

    // 地图瓦片（简化渲染）
    const mapW = tilemap.width;
    const mapH = tilemap.height;
    const scaleX = this.width / mapW;
    const scaleY = this.height / mapH;

    // 渲染碰撞层（墙壁）
    const collisionRects = tilemap.getCollisionRects();
    ctx.fillStyle = '#3a3a3a';
    for (const rect of collisionRects) {
      ctx.fillRect(
        x + rect.x * scaleX,
        y + rect.y * scaleY,
        Math.max(1, rect.width * scaleX),
        Math.max(1, rect.height * scaleY)
      );
    }

    // 实体标记
    for (const entity of entities) {
      if (!entity.active) continue;

      let color = '#666';
      let size = 2;

      if (entity instanceof Bonfire) {
        color = '#ff8844';
        size = 3;
      } else if (entity instanceof Enemy) {
        if (entity.enemyData.category === 'boss') {
          color = '#ff0000';
          size = 4;
        } else if (entity.enemyData.category === 'elite') {
          color = '#ff8800';
          size = 3;
        } else {
          color = '#cc4444';
          size = 2;
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(
        x + entity.position.x * scaleX - size / 2,
        y + entity.position.y * scaleY - size / 2,
        size,
        size
      );
    }

    // 玩家标记（闪烁）
    const blink = Math.floor(Date.now() / 300) % 2 === 0;
    ctx.fillStyle = blink ? '#4488ff' : '#88bbff';
    ctx.fillRect(
      x + player.position.x * scaleX - 2,
      y + player.position.y * scaleY - 2,
      4,
      4
    );

    // 标签
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'right';
    ctx.fillText('MAP', x + this.width, y + this.height + 12);
    ctx.textAlign = 'left';
  }
}
