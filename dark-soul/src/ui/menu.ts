import type { InputManager } from '../core/input';
import type { GameEngine } from '../core/engine';
import { randomFloat } from '../utils/random';

interface MenuParticle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string;
}

/** 主菜单 — 新游戏/继续/设置，粒子背景动画 */
export class MainMenu {
  private selectedOption: number = 0;
  private options: string[] = ['新的游戏', '继续游戏', '设置'];
  private particles: MenuParticle[] = [];
  private titleAlpha: number = 0;
  private titleTimer: number = 0;
  private menuAlpha: number = 0;

  private menuState: 'main' | 'settings' = 'main';
  private selectedSetting: number = 0;
  private settings = ['音乐音量', '音效音量'];

  onStartGame: (() => void) | null = null;
  onContinueGame: (() => void) | null = null;
  onOpenSaveSlots: ((mode: 'save' | 'load') => void) | null = null;

  update(deltaTime: number, input: InputManager): void {
    this.titleTimer += deltaTime;

    // 标题淡入
    if (this.titleTimer < 2000) {
      this.titleAlpha = this.titleTimer / 2000;
    } else {
      this.titleAlpha = 1;
    }

    // 菜单选项延迟显示
    if (this.titleTimer > 1000) {
      this.menuAlpha = Math.min(1, (this.titleTimer - 1000) / 500);
    }

    // 粒子更新
    this.updateParticles(deltaTime);
    this.spawnParticle();

    // 输入处理
    if (this.menuState === 'main') {
      if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
        this.selectedOption = (this.selectedOption - 1 + this.options.length) % this.options.length;
      }
      if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
        this.selectedOption = (this.selectedOption + 1) % this.options.length;
      }
      if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
        this.selectOption();
      }
    } else if (this.menuState === 'settings') {
      if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
        this.selectedSetting = (this.selectedSetting - 1 + this.settings.length) % this.settings.length;
      }
      if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
        this.selectedSetting = (this.selectedSetting + 1) % this.settings.length;
      }
      if (input.isKeyPressed('Escape')) {
        this.menuState = 'main';
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    // 背景渐变
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0a0a0a');
    bgGrad.addColorStop(0.5, '#1a0a00');
    bgGrad.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 背景粒子
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha * 0.6;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 标题
    ctx.globalAlpha = this.titleAlpha;
    ctx.font = 'bold 56px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 标题描边
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeText('DARK SOULS', width / 2, height / 3 - 20);

    // 标题文字
    const titleGrad = ctx.createLinearGradient(width / 2 - 200, height / 3 - 50, width / 2 + 200, height / 3 + 10);
    titleGrad.addColorStop(0, '#cc8822');
    titleGrad.addColorStop(0.5, '#ffcc44');
    titleGrad.addColorStop(1, '#cc8822');
    ctx.fillStyle = titleGrad;
    ctx.fillText('DARK SOULS', width / 2, height / 3 - 20);

    // 副标题
    ctx.font = '16px serif';
    ctx.fillStyle = '#886644';
    ctx.fillText('Web Edition', width / 2, height / 3 + 30);

    // 菜单选项
    ctx.globalAlpha = this.menuAlpha;
    const startY = height / 2 + 40;
    for (let i = 0; i < this.options.length; i++) {
      const y = startY + i * 45;
      const isSelected = i === this.selectedOption;

      if (isSelected) {
        // 选中高亮
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(width / 2 - 120, y - 18, 240, 36);

        // 左右装饰线
        ctx.strokeStyle = '#cc8822';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width / 2 - 120, y);
        ctx.lineTo(width / 2 - 90, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(width / 2 + 90, y);
        ctx.lineTo(width / 2 + 120, y);
        ctx.stroke();
      }

      ctx.font = isSelected ? 'bold 22px serif' : '20px serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#886644';
      ctx.fillText(this.options[i], width / 2, y);
    }

    // 底部提示
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText('↑↓ 选择  Enter 确认', width / 2, height - 40);

    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  private selectOption(): void {
    switch (this.selectedOption) {
      case 0: // 新游戏
        this.onStartGame?.();
        break;
      case 1: // 继续
        this.onOpenSaveSlots?.('load');
        break;
      case 2: // 设置
        this.menuState = 'settings';
        break;
    }
  }

  private spawnParticle(): void {
    if (this.particles.length > 60) return;
    if (Math.random() > 0.4) return;

    const colors = ['#ff6600', '#ff8800', '#ffaa00', '#cc4400', '#ffcc22'];
    this.particles.push({
      x: randomFloat(0, 1280),
      y: 720 + 10,
      vx: randomFloat(-10, 10),
      vy: randomFloat(-80, -30),
      life: randomFloat(1500, 3000),
      maxLife: randomFloat(1500, 3000),
      size: randomFloat(1, 4),
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  private updateParticles(deltaTime: number): void {
    const dt = deltaTime / 1000;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= deltaTime;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }
}
