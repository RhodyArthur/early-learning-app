import { Injectable, signal } from '@angular/core';
import Dexie, { Table } from 'dexie';

/** A child's progress on a single skill within a subject — difficulty level and streak counters. */
export interface SkillProgress {
  id?: number;
  subjectId: string;
  skillId: string;
  difficultyLevel: number;   // 1 | 2 | 3
  correctStreak: number;     // resets on step change
  incorrectStreak: number;   // resets on step change
  masteredAt: Date | null;   // set when difficulty hits max and correctStreak >= 3
  lastPracticedAt: Date;
}

/** A record of one practice session for a subject — used to build the parent summary view. */
export interface SessionLog {
  id?: number;
  date: Date;
  subjectId: string;
  skillsPracticed: string[];  // skill IDs
  activitiesCompleted: number;
  durationSeconds: number;
}

/**
 * Internal Dexie database definition. Kept private to this file — nothing outside
 * AppDbService should ever import or reference this class or its tables directly.
 */
class AppDb extends Dexie {
  skillProgress!: Table<SkillProgress, number>;
  sessionLog!: Table<SessionLog, number>;

  constructor() {
    super('EarlyLearningDb');
    this.version(1).stores({
      skillProgress: '++id, subjectId, skillId',
      sessionLog: '++id, date, subjectId'
    });
  }
}

/** Wraps the local IndexedDB (via Dexie) holding all skill progress and session history. Nothing is ever transmitted off-device. */
@Injectable({ providedIn: 'root' })
export class AppDbService {
  private readonly db = new AppDb();

  /** Whether a read or write against IndexedDB is currently in flight. */
  readonly isBusy = signal(false);

  /**
   * Returns the progress row for the given subject and skill, creating and persisting
   * a default row (difficultyLevel 1, zeroed streaks, not mastered) if one doesn't exist yet.
   */
  async getProgress(subjectId: string, skillId: string): Promise<SkillProgress> {
    this.isBusy.set(true);
    try {
      const existing = await this.db.skillProgress
        .where({ subjectId, skillId })
        .first();

      if (existing) {
        return existing;
      }

      const defaultProgress: SkillProgress = {
        subjectId,
        skillId,
        difficultyLevel: 1,
        correctStreak: 0,
        incorrectStreak: 0,
        masteredAt: null,
        lastPracticedAt: new Date()
      };

      const id = await this.db.skillProgress.add(defaultProgress);
      return { ...defaultProgress, id };
    } finally {
      this.isBusy.set(false);
    }
  }

  /** Creates or updates the given SkillProgress row, keyed by its id. */
  async saveProgress(progress: SkillProgress): Promise<void> {
    this.isBusy.set(true);
    try {
      await this.db.skillProgress.put(progress);
    } finally {
      this.isBusy.set(false);
    }
  }

  /** Adds a new session log entry and returns the id assigned to it. */
  async addSessionLog(log: Omit<SessionLog, 'id'>): Promise<number> {
    this.isBusy.set(true);
    try {
      return await this.db.sessionLog.add(log as SessionLog);
    } finally {
      this.isBusy.set(false);
    }
  }

  /** Applies a partial update to an existing session log entry identified by id. */
  async updateSessionLog(id: number, patch: Partial<SessionLog>): Promise<void> {
    this.isBusy.set(true);
    try {
      await this.db.sessionLog.update(id, patch);
    } finally {
      this.isBusy.set(false);
    }
  }

  /**
   * Returns all session logs, or only those matching the given subjectId when provided.
   */
  async getSessionLogs(subjectId?: string): Promise<SessionLog[]> {
    this.isBusy.set(true);
    try {
      if (subjectId) {
        return await this.db.sessionLog.where({ subjectId }).toArray();
      }
      return await this.db.sessionLog.toArray();
    } finally {
      this.isBusy.set(false);
    }
  }
}
