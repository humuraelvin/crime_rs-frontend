import { Injectable } from '@angular/core';
import { DemoDb, DEMO_DB_VERSION, buildSeed } from './demo-data';

const STORAGE_KEY = 'crs_demo_db';

/**
 * Tiny localStorage-backed database used while the app runs in demo mode.
 * The whole DB is read once, mutated in memory and written back after every change.
 */
@Injectable({ providedIn: 'root' })
export class DemoStoreService {
  private db: DemoDb | null = null;

  get data(): DemoDb {
    if (!this.db) {
      this.db = this.load();
    }
    return this.db;
  }

  nextId(table: keyof DemoDb['nextId']): number {
    const id = this.data.nextId[table] || 1;
    this.data.nextId[table] = id + 1;
    return id;
  }

  save(): void {
    if (!this.db) { return; }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
    } catch {
      // Storage quota exceeded (e.g. a very large upload): keep working in memory.
    }
  }

  reset(): void {
    this.db = buildSeed();
    this.save();
  }

  private load(): DemoDb {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoDb;
        if (parsed && parsed.version === DEMO_DB_VERSION) {
          return parsed;
        }
      }
    } catch {
      // fall through to a fresh seed
    }
    const seed = buildSeed();
    this.db = seed;
    this.save();
    return seed;
  }
}
