import { Entity } from './entity';
import type { Player } from './player';
import type { Camera } from '../core/camera';
import type { Vector2, DialogData } from '../types';
import { getDialogData } from '../ui/dialog';
import { ArtGenerator } from '../effects/art-generator';

/** NPC 实体 — 接近时显示对话提示，交互触发对话系统 */
export class NPC extends Entity {
  npcId: string;
  name: string;
  dialogId: string;
  interactRange: number = 50;
  private showPrompt: boolean = false;

  // NPC闲置动画
  private idleTimer: number = 0;
  private idleDirection: number = 1;

  constructor(position: Vector2, id: string, name: string, dialogId: string) {
    super(position);
    this.npcId = id;
    this.name = name;
    this.dialogId = dialogId;
    this.collisionLayer = 'wall';
    this.bounds = { x: 0, y: 0, width: 24, height: 24 };
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    this.idleTimer += deltaTime;

    // 轻微呼吸动画
    if (this.idleTimer > 2000) {
      this.idleTimer = 0;
      this.idleDirection *= -1;
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.active) return;
    const screen = camera.worldToScreen(this.position);

    // 身体（程序化像素精灵）
    ArtGenerator.drawNPC(ctx, screen.x, screen.y);

    // 名字
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dda520';
    ctx.fillText(this.name, screen.x, screen.y - this.bounds.height / 2 - 18);

    // 互动提示
    if (this.showPrompt) {
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText('按 E 对话', screen.x, screen.y + 20);
    }

    ctx.textAlign = 'left';
  }

  checkPlayerProximity(player: Player): void {
    this.showPrompt = this.distanceTo(player) < this.interactRange;
  }

  canInteract(player: Player): boolean {
    return this.distanceTo(player) < this.interactRange;
  }
}
