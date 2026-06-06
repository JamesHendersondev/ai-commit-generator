export class KeyRotationManager {
  private keys: string[];
  private currentIndex: number;
  private failedKeys: Set<string>;

  constructor(keys: string[]) {
    this.keys = keys;
    this.currentIndex = 0;
    this.failedKeys = new Set();
  }

  getCurrentKey(): string {
    if (this.keys.length === 0) {
      throw new Error('No API keys configured ok');
    }

    let attempts = 0;
    while (attempts < this.keys.length) {
      const key = this.keys[this.currentIndex];
      if (!this.failedKeys.has(key)) {
        return key;
      }
      this.rotate();
      attempts++;
    }

    throw new Error('All API keys have failed or are rate limited');
  }

  rotate(): void {
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
  }

  markFailed(key: string): void {
    this.failedKeys.add(key);
    this.rotate();
  }

  reset(): void {
    this.failedKeys.clear();
    this.currentIndex = 0;
  }
}

