import type { Rect } from '../types';

/** Canvas 渲染器 — 管理画布尺寸、清屏和渲染上下文 */
export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  readonly canvas: HTMLCanvasElement;

  // 光照离屏Canvas
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = canvas.width;
    this.lightCanvas.height = canvas.height;
    this.lightCtx = this.lightCanvas.getContext('2d')!;
  }

  clear(color: string = '#000'): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawRect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  drawRectStroke(
    x: number, y: number, w: number, h: number,
    color: string, lineWidth: number = 1
  ): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.strokeRect(x, y, w, h);
  }

  drawCircle(x: number, y: number, radius: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawCircleStroke(x: number, y: number, radius: number, color: string, lineWidth: number = 1): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.stroke();
  }

  drawLine(
    x1: number, y1: number, x2: number, y2: number,
    color: string, lineWidth: number = 1
  ): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
  }

  drawSprite(
    image: HTMLImageElement,
    srcRect: Rect,
    destRect: Rect,
    flipX: boolean = false,
    rotation: number = 0
  ): void {
    this.ctx.save();

    const cx = destRect.x + destRect.width / 2;
    const cy = destRect.y + destRect.height / 2;
    this.ctx.translate(cx, cy);

    if (rotation !== 0) this.ctx.rotate(rotation);

    if (flipX) this.ctx.scale(-1, 1);

    this.ctx.drawImage(
      image,
      srcRect.x, srcRect.y, srcRect.width, srcRect.height,
      -destRect.width / 2, -destRect.height / 2, destRect.width, destRect.height
    );

    this.ctx.restore();
  }

  drawText(
    text: string,
    x: number, y: number,
    options?: {
      font?: string;
      color?: string;
      align?: CanvasTextAlign;
      baseline?: CanvasTextBaseline;
      shadow?: boolean;
    }
  ): void {
    const {
      font = '16px sans-serif',
      color = '#fff',
      align = 'left',
      baseline = 'top',
      shadow = false,
    } = options ?? {};

    this.ctx.save();
    this.ctx.font = font;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = baseline;

    if (shadow) {
      this.ctx.fillStyle = '#000';
      this.ctx.fillText(text, x + 1, y + 1);
    }

    this.ctx.fillStyle = color;
    this.ctx.fillText(text, x, y);
    this.ctx.restore();
  }

  save(): void {
    this.ctx.save();
  }

  restore(): void {
    this.ctx.restore();
  }

  translate(x: number, y: number): void {
    this.ctx.translate(x, y);
  }

  rotate(angle: number): void {
    this.ctx.rotate(angle);
  }

  scale(x: number, y: number): void {
    this.ctx.scale(x, y);
  }

  resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.lightCanvas.width = width;
    this.lightCanvas.height = height;
    this.ctx.imageSmoothingEnabled = false;
  }
}
