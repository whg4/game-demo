interface AssetManifest {
  sprites: Record<string, string>;
  audio: Record<string, string>;
  fonts: Record<string, string>;
}

/** 资源加载器 — 异步加载图片/音频/字体资源，支持进度回调 */
export class AssetLoader {
  private images: Map<string, HTMLImageElement> = new Map();
  private audioBuffers: Map<string, AudioBuffer> = new Map();
  private fonts: Map<string, FontFace> = new Map();

  private total: number = 0;
  private loadedCount: number = 0;

  onProgress: ((loaded: number, total: number) => void) | null = null;

  async loadManifest(manifest: AssetManifest): Promise<void> {
    this.total =
      Object.keys(manifest.sprites).length +
      Object.keys(manifest.audio).length +
      Object.keys(manifest.fonts).length;

    const promises: Promise<void>[] = [];

    for (const [key, src] of Object.entries(manifest.sprites)) {
      promises.push(this.loadImage(key, src));
    }
    for (const [key, src] of Object.entries(manifest.audio)) {
      promises.push(this.loadAudio(key, src));
    }
    for (const [key, src] of Object.entries(manifest.fonts)) {
      promises.push(this.loadFont(key, src));
    }

    await Promise.all(promises);
  }

  async loadImage(key: string, src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        this.loadedCount++;
        this.onProgress?.(this.loadedCount, this.total);
        resolve();
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  async loadAudio(key: string, src: string): Promise<void> {
    try {
      const response = await fetch(src);
      const arrayBuffer = await response.arrayBuffer();
      const audioCtx = new AudioContext();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      this.audioBuffers.set(key, audioBuffer);
    } catch {
      console.warn(`Failed to load audio: ${src}`);
    }
    this.loadedCount++;
    this.onProgress?.(this.loadedCount, this.total);
  }

  async loadFont(key: string, src: string): Promise<void> {
    try {
      const font = new FontFace(key, `url(${src})`);
      await font.load();
      document.fonts.add(font);
      this.fonts.set(key, font);
    } catch {
      console.warn(`Failed to load font: ${src}`);
    }
    this.loadedCount++;
    this.onProgress?.(this.loadedCount, this.total);
  }

  getImage(key: string): HTMLImageElement {
    const img = this.images.get(key);
    if (!img) throw new Error(`Image not loaded: ${key}`);
    return img;
  }

  getImageOrNull(key: string): HTMLImageElement | null {
    return this.images.get(key) ?? null;
  }

  getAudio(key: string): AudioBuffer {
    const buf = this.audioBuffers.get(key);
    if (!buf) throw new Error(`Audio not loaded: ${key}`);
    return buf;
  }

  getProgress(): number {
    return this.total === 0 ? 1 : this.loadedCount / this.total;
  }
}
