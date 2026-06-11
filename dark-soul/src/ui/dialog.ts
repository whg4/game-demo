import type { DialogData, DialogLine } from '../types';

// 对话数据缓存
let dialogDataCache: Map<string, DialogData> = new Map();

export function setDialogDataCache(data: DialogData[]): void {
  dialogDataCache = new Map(data.map((d) => [d.id, d]));
}

export function getDialogData(id: string): DialogData | null {
  return dialogDataCache.get(id) ?? null;
}

/** 对话系统 — 打字机效果、选择支导航、对话跳转 */
export class DialogSystem {
  isActive: boolean = false;
  private currentDialog: DialogData | null = null;
  private currentLineIndex: number = 0;
  private displayedText: string = '';
  private textTimer: number = 0;
  private charsPerSecond: number = 40;
  private isTextComplete: boolean = false;
  private selectedChoiceIdx: number = 0;

  /** 当前选择支索引（供引擎读取） */
  get selectedChoice(): number { return this.selectedChoiceIdx; }
  /** 当前对话行（供引擎判断是否有选择支） */
  get currentLine(): DialogLine | null {
    return this.currentDialog?.lines[this.currentLineIndex] ?? null;
  }
  /** 当前文字是否已完全显示 */
  get isLineTextComplete(): boolean { return this.isTextComplete; }

  private static readonly BOX = {
    x: 100, y: 520, width: 1080, height: 160,
    padding: 20,
  };

  startDialog(dialogId: string): void {
    const data = getDialogData(dialogId);
    if (!data) return;
    this.currentDialog = data;
    this.currentLineIndex = 0;
    this.displayedText = '';
    this.textTimer = 0;
    this.isTextComplete = false;
    this.isActive = true;
    this.selectedChoiceIdx = 0;
  }

  update(deltaTime: number): void {
    if (!this.isActive || !this.currentDialog) return;

    const line = this.currentDialog.lines[this.currentLineIndex];
    if (!line) return;

    if (!this.isTextComplete) {
      this.textTimer += deltaTime;
      const charsToShow = Math.floor((this.textTimer / 1000) * this.charsPerSecond);
      this.displayedText = line.text.substring(0, charsToShow);

      if (charsToShow >= line.text.length) {
        this.isTextComplete = true;
        this.displayedText = line.text;
      }
    }
  }

  advance(): boolean {
    if (!this.isActive || !this.currentDialog) return false;

    const line = this.currentDialog.lines[this.currentLineIndex];

    // 文字未显示完：立即显示全部
    if (!this.isTextComplete) {
      this.isTextComplete = true;
      this.displayedText = line.text;
      return true;
    }

    // 有选择支：等待玩家选择
    if (line.choices && line.choices.length > 0) {
      return true;
    }

    // 下一句
    this.currentLineIndex++;
    if (this.currentLineIndex >= this.currentDialog.lines.length) {
      this.close();
      return false;
    }

    this.displayedText = '';
    this.textTimer = 0;
    this.isTextComplete = false;
    this.selectedChoiceIdx = 0;
    return true;
  }

  selectChoice(index: number): void {
    if (!this.currentDialog) return;
    const line = this.currentDialog.lines[this.currentLineIndex];
    if (!line?.choices) return;
    if (index < 0 || index >= line.choices.length) return;
    this.selectedChoiceIdx = index;
  }

  confirmChoice(): string | null {
    if (!this.currentDialog) return null;
    const line = this.currentDialog.lines[this.currentLineIndex];
    if (!line?.choices) return null;
    const choice = line.choices[this.selectedChoiceIdx];
    return choice?.nextId ?? null;
  }

  close(): void {
    this.isActive = false;
    this.currentDialog = null;
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive || !this.currentDialog) return;

    const line = this.currentDialog.lines[this.currentLineIndex];
    if (!line) return;

    const { x, y, width: bw, height: bh, padding } = DialogSystem.BOX;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, bw, bh);

    // 说话者名字
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'left';
    ctx.fillText(line.speaker, x + padding, y + padding + 10);

    // 装饰线
    ctx.strokeStyle = '#553311';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + padding, y + padding + 18);
    ctx.lineTo(x + bw - padding, y + padding + 18);
    ctx.stroke();

    // 对话文字
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ddd';
    this.wrapText(ctx, this.displayedText, x + padding, y + padding + 40, bw - padding * 2, 22);

    // 选择支
    if (this.isTextComplete && line.choices && line.choices.length > 0) {
      const choiceY = y + bh - 20 - line.choices.length * 24;
      for (let i = 0; i < line.choices.length; i++) {
        const cy = choiceY + i * 24;
        const isSelected = i === this.selectedChoiceIdx;
        ctx.font = isSelected ? 'bold 14px sans-serif' : '14px sans-serif';
        ctx.fillStyle = isSelected ? '#ffcc44' : '#888';
        ctx.fillText(`${isSelected ? '▸ ' : '  '}${line.choices[i].text}`, x + padding + 20, cy);
      }
    }

    // 继续提示
    if (this.isTextComplete && (!line.choices || line.choices.length === 0)) {
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#666';
      ctx.textAlign = 'right';
      ctx.fillText('按空格继续 ▾', x + bw - padding, y + bh - 10);
    }

    ctx.textAlign = 'left';
  }

  private wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
    let line = '';
    let currentY = y;
    for (const char of text) {
      const testLine = line + char;
      if (ctx.measureText(testLine).width > maxWidth) {
        ctx.fillText(line, x, currentY);
        line = char;
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  }
}
