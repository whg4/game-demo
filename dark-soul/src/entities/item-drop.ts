import { Entity } from './entity';
import type { Player } from './player';
import type { Camera } from '../core/camera';
import type { Vector2 } from '../types';
import { getItemData } from '../systems/inventory';
import { getWeaponData } from '../systems/equipment';
import { getArmorData } from '../systems/equipment';
import { getRingData } from '../systems/rings';
import { ArtGenerator } from '../effects/art-generator';

/** 物品掉落实体 — 敌人死亡或宝箱掉落的可拾取物品 */
export class ItemDrop extends Entity {
  itemId: string;
  quantity: number;
  private bobTimer: number = 0;
  private glowTimer: number = 0;

  constructor(position: Vector2, itemId: string, quantity: number = 1) {
    super(position);
    this.itemId = itemId;
    this.quantity = quantity;
    this.collisionLayer = 'item';
    this.bounds = { x: 0, y: 0, width: 16, height: 16 };
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    this.bobTimer += deltaTime;
    this.glowTimer += deltaTime;
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.active) return;

    const screen = camera.worldToScreen(this.position);
    const bobOffset = Math.sin(this.bobTimer / 400) * 3;

    // 发光效果
    const glowAlpha = 0.2 + Math.sin(this.glowTimer / 300) * 0.1;
    const gradient = ctx.createRadialGradient(
      screen.x, screen.y + bobOffset, 0,
      screen.x, screen.y + bobOffset, 20
    );
    gradient.addColorStop(0, `rgba(255,200,50,${glowAlpha})`);
    gradient.addColorStop(1, 'rgba(255,200,50,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(screen.x - 20, screen.y + bobOffset - 20, 40, 40);

    // 物品图标（程序化像素精灵）
    const data = getItemData(this.itemId);
    const weaponData = getWeaponData(this.itemId);
    const armorData = getArmorData(this.itemId);
    const ringData = getRingData(this.itemId);
    let itemType: string = data?.type ?? 'consumable';
    if (weaponData) itemType = 'weapon';
    else if (armorData) itemType = 'armor';
    else if (ringData) itemType = 'ring';
    ArtGenerator.drawItemDrop(ctx, screen.x, screen.y + bobOffset, itemType);

    // 数量
    if (this.quantity > 1) {
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${this.quantity}`, screen.x, screen.y + bobOffset + 14);
      ctx.textAlign = 'left';
    }
  }

  protected getPlaceholderColor(): string {
    return '#dda520';
  }

  collect(player: Player): void {
    if (!this.active) return;
    // 由外部 InventorySystem 处理添加
    this.active = false;
  }

  private getItemColor(type: string): string {
    switch (type) {
      case 'consumable': return '#44aa44';
      case 'soul': return '#ddaa22';
      case 'key': return '#4488ff';
      case 'material': return '#888888';
      case 'humanity': return '#aa44cc';
      default: return '#aaaaaa';
    }
  }
}
