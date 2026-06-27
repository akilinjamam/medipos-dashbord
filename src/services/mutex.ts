/**
 * Tiny promise-based mutex used to single-flight the silent token refresh, so a
 * burst of concurrent 401s results in exactly one `/auth/refresh` round-trip.
 */
export class Mutex {
  private locked = false;
  private waiters: Array<() => void> = [];

  isLocked(): boolean {
    return this.locked;
  }

  /** Acquire the lock; resolves with a `release` callback. */
  async acquire(): Promise<() => void> {
    while (this.locked) {
      await new Promise<void>((resolve) => this.waiters.push(resolve));
    }
    this.locked = true;
    return () => this.release();
  }

  /** Resolves immediately if unlocked, otherwise when the lock is released. */
  async waitForUnlock(): Promise<void> {
    if (!this.locked) return;
    await new Promise<void>((resolve) => this.waiters.push(resolve));
  }

  private release(): void {
    this.locked = false;
    const waiters = this.waiters;
    this.waiters = [];
    waiters.forEach((w) => w());
  }
}
