import type { Player } from '../entities/player';
import type { Enemy } from '../entities/enemy';
import type { Camera } from '../core/camera';
import { clamp } from '../utils/math';

/** 游戏内 HUD — HP/体力条（含延迟追赶动画）、灵魂数、Boss 血条 */
export class HUD {
  // 布局常量
  private static readonly HP_BAR = { x: 20, y: 660, width: 250, height: 20 };
  private static readonly STAMINA_BAR = { x: 20, y: 688, width: 250, height: 14 };
  private static readonly SOULS_POS = { x: 20, y: 645 };
  private static readonly BOSS_HP = { x: 260, y: 30, width: 760, height: 20 };

  // 延迟追赶动画
  private hpDisplay: number = 1;
  private staminaDisplay: number = 1;
  private bossHpDisplay: number = 1;

  update(deltaTime: number, player: Player, boss?: Enemy): void {
    const hpRatio = player.hp / player.maxHP;
    const staminaRatio = player.stamina / player.stats.maxStamina;

    // HP条延迟追赶（慢速下降）
    this.hpDisplay = this.lerp(this.hpDisplay, hpRatio, 0.05);
    this.staminaDisplay = this.lerp(this.staminaDisplay, staminaRatio, 0.15);

    if (boss) {
      const bossRatio = boss.hp / boss.maxHP;
      this.bossHpDisplay = this.lerp(this.bossHpDisplay, bossRatio, 0.03);
    }
  }

  render(ctx: CanvasRenderingContext2D, player: Player, boss?: Enemy): void {
    this.renderHPBar(ctx, player);
    this.renderStaminaBar(ctx, player);
    this.renderSouls(ctx, player.stats.heldSouls);
    this.renderQuickSlots(ctx);

    if (boss && boss.active && !boss.isDead()) {
      this.renderBossHP(ctx, boss);
    }
  }

  private renderHPBar(ctx: CanvasRenderingContext2D, player: Player): void {
    const { x, y, width, height } = HUD.HP_BAR;
    const hpRatio = player.hp / player.maxHP;

    // 背景
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - 1, y - 1, width + 2, height + 2);

    // 延迟追赶条（白色/浅红）
    ctx.fillStyle = '#662222';
    ctx.fillRect(x, y, width * clamp(this.hpDisplay, 0, 1), height);

    // 实际HP条（深红）
    ctx.fillStyle = '#aa1111';
    ctx.fillRect(x, y, width * clamp(hpRatio, 0, 1), height);

    // 高光
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, 'rgba(255,255,255,0.15)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, width * clamp(hpRatio, 0, 1), height);

    // 边框
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);

    // 数值文字
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${player.hp} / ${player.maxHP}`, x + width / 2, y + height - 4);
    ctx.textAlign = 'left';
  }

  private renderStaminaBar(ctx: CanvasRenderingContext2D, player: Player): void {
    const { x, y, width, height } = HUD.STAMINA_BAR;
    const staminaRatio = player.stamina / player.stats.maxStamina;

    // 背景
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - 1, y - 1, width + 2, height + 2);

    // 耗尽时闪烁红色
    const barColor = player.isExhausted
      ? (Math.floor(Date.now() / 150) % 2 === 0 ? '#cc2222' : '#882222')
      : '#22882a';

    // 延迟追赶条
    ctx.fillStyle = '#114415';
    ctx.fillRect(x, y, width * clamp(this.staminaDisplay, 0, 1), height);

    // 实际体力条
    ctx.fillStyle = barColor;
    ctx.fillRect(x, y, width * clamp(staminaRatio, 0, 1), height);

    // 边框
    ctx.strokeStyle = '#556655';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);
  }

  private renderSouls(ctx: CanvasRenderingContext2D, souls: number): void {
    const { x, y } = HUD.SOULS_POS;
    ctx.font = '13px monospace';
    ctx.fillStyle = '#dda520';
    ctx.textAlign = 'left';
    ctx.fillText(`灵魂数: ${souls}`, x, y);
  }

  private renderBossHP(ctx: CanvasRenderingContext2D, boss: Enemy): void {
    const { x, y, width, height } = HUD.BOSS_HP;
    const hpRatio = boss.hp / boss.maxHP;

    // Boss名字
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#cc9922';
    ctx.textAlign = 'center';
    ctx.fillText(boss.enemyData.name, x + width / 2, y - 8);

    // 背景
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x - 1, y - 1, width + 2, height + 2);

    // 延迟追赶条
    ctx.fillStyle = '#441111';
    ctx.fillRect(x, y, width * clamp(this.bossHpDisplay, 0, 1), height);

    // 实际HP条
    ctx.fillStyle = '#cc2222';
    ctx.fillRect(x, y, width * clamp(hpRatio, 0, 1), height);

    // 边框
    ctx.strokeStyle = '#aa7722';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);

    ctx.textAlign = 'left';
  }

  private renderQuickSlots(ctx: CanvasRenderingContext2D): void {
    const startX = 540;
    const y = 688;
    const slotSize = 36;
    const gap = 4;

    for (let i = 0; i < 4; i++) {
      const x = startX + i * (slotSize + gap);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(x, y, slotSize, slotSize);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, slotSize, slotSize);

      // 槽位编号
      ctx.font = '10px monospace';
      ctx.fillStyle = '#666';
      ctx.fillText(`${i + 1}`, x + 3, y + 12);
    }
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }
}
