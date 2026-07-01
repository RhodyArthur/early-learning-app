import { Injectable, signal, inject } from '@angular/core';
import { AppDbService } from '../db/app-db.service';
import { ContentService } from '../content/content.service';
import { Activity, SubjectId } from '../../../shared/models/activity.model';

/** Selects the next activity for a child based on their recent performance using a simple streak rule. */
@Injectable({ providedIn: 'root' })
export class AdaptiveService {
  private db = inject(AppDbService);
  private content = inject(ContentService);

  /** Whether the adaptive engine is currently processing an answer. */
  readonly isProcessing = signal(false);

  /**
   * Records whether the child's last answer was correct, updates streak counters,
   * and adjusts difficulty level (up on 3 correct in a row, down on 3 incorrect in
   * a row) or marks the skill mastered when 3 correct in a row occur at the max
   * difficulty level. Persists the updated progress via AppDbService.
   */
  async recordAnswer(subjectId: SubjectId, skillId: string, correct: boolean): Promise<void> {
    this.isProcessing.set(true);
    try {
      const progress = await this.db.getProgress(subjectId, skillId);

      if (correct) {
        progress.correctStreak += 1;
        progress.incorrectStreak = 0;

        if (progress.correctStreak >= 3 && progress.difficultyLevel < 3) {
          progress.difficultyLevel += 1;
          progress.correctStreak = 0;
        } else if (progress.correctStreak >= 3 && progress.difficultyLevel === 3) {
          progress.masteredAt = new Date();
          progress.correctStreak = 0;
        }
      } else {
        progress.incorrectStreak += 1;
        progress.correctStreak = 0;

        if (progress.incorrectStreak >= 3 && progress.difficultyLevel > 1) {
          progress.difficultyLevel -= 1;
          progress.incorrectStreak = 0;
        }
        // If incorrectStreak >= 3 and difficultyLevel is already 1, difficulty
        // stays at 1 — a hint audio cue is triggered elsewhere, not this service's job.
      }

      progress.lastPracticedAt = new Date();
      await this.db.saveProgress(progress);
    } finally {
      this.isProcessing.set(false);
    }
  }

  /**
   * Returns the next activity for the given subject and skill at the child's current
   * difficulty level, chosen at random from that level's activity pool. Excludes
   * lastActivityId from the pool (when provided) so the same activity isn't repeated.
   */
  async getNextActivity(
    subjectId: SubjectId,
    skillId: string,
    lastActivityId?: string
  ): Promise<Activity> {
    const progress = await this.db.getProgress(subjectId, skillId);
    const skillContent = await this.content.loadSkill(subjectId, skillId);
    const activitiesAtLevel = skillContent.difficulties[progress.difficultyLevel] ?? [];
    const pool = activitiesAtLevel.filter(a => a.id !== lastActivityId);
    const candidates = pool.length > 0 ? pool : activitiesAtLevel;
    const index = Math.floor(Math.random() * candidates.length);
    return candidates[index];
  }
}
