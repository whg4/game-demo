import type { Vector2 } from '../types';
import type { Camera } from '../core/camera';

interface DamageNumber {
  position: Vector2;
  text: string;
  color: string;
  fontSize: number;
  life: number;
  maxLife: number;
  velocity: Vector2;
}

/** 伤害数字系统 — 受击时弹出浮动数字（普通/暴击/玩家受伤/治愈） */
export class DamageNumberSystem {
  numbers: DamageNumber[] = [];

  spawn(position: Vector2, amount: number, type: 'normal' | 'critical' | 'player' | 'heal'): void {
    let color: string;
    let fontSize: number;
    let text: string;

    switch (type) {
      case 'critical':
        color = '#ffdd44';
        fontSize = 20;
        text = `${amount}`;
        break;
      case 'player':
        color = '#ff4444';
        fontSize = 16;
        text = `-${amount}`;
        break;
      case 'heal':
        color = '#44ff44';
        fontSize = 16;
        text = `+${amount}`;
        break;
      default:
        color = '#ffffff';
        fontSize = 14;
        text = `${amount}`;
    }

    this.numbers.push({
      position: { x: position.x + (Math.random() - 0.5) * 20, y: position.y - 10 },
      text,
      color,
      fontSize,
      life: 1000,
      maxLife: 1000,
      velocity: { x: (Math.random() - 0.5) * 30, y: -60 },
    });
  }

  update(deltaTime: number): void {
    const dt = deltaTime / 1000;
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.life -= deltaTime;
      n.position.x += n.velocity.x * dt;
      n.position.y += n.velocity.y * dt;
      n.velocity.y += 80 * dt; // 轻微下落

      if (n.life <= 0) {
        this.numbers.splice(i, 1);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    for (const n of this.numbers) {
      const screen = camera.worldToScreen(n.position);
      const alpha = Math.min(1, n.life / (n.maxLife * 0.3)); // 最后30%时间淡出
      ctx.globalAlpha = alpha;

      ctx.font = `bold ${n.fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 描边
      ctx.fillStyle = '#000';
      ctx.fillText(n.text, screen.x + 1, screen.y + 1);
      ctx.fillText(n.text, screen.x - 1, screen.y - 1);

      // 文字
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, screen.x, screen.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  clear(): void {
    this.numbers.length = 0;
  }
}
