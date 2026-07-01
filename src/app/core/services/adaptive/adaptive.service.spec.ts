import { TestBed } from '@angular/core/testing';
import { AdaptiveService } from './adaptive.service';
import { AppDbService, SkillProgress } from '../db/app-db.service';
import { ContentService } from '../content/content.service';
import { Activity, SkillContent } from '../../../shared/models/activity.model';

describe('AdaptiveService', () => {
  let service: AdaptiveService;
  let dbSpy: { getProgress: ReturnType<typeof vi.fn>; saveProgress: ReturnType<typeof vi.fn> };
  let contentSpy: { loadSkill: ReturnType<typeof vi.fn> };

  const makeProgress = (overrides: Partial<SkillProgress> = {}): SkillProgress => ({
    id: 1,
    subjectId: 'letters',
    skillId: 'letter-a',
    difficultyLevel: 1,
    correctStreak: 0,
    incorrectStreak: 0,
    masteredAt: null,
    lastPracticedAt: new Date(0),
    ...overrides,
  });

  const makeActivity = (id: string): Activity => ({
    id,
    type: 'tap-letter',
    promptText: `prompt-${id}`,
    promptAudio: `audio-${id}.mp3`,
    correctAnswer: 'a',
    choices: ['a', 'b', 'c'],
    feedback: {
      correctText: 'Great job!',
      correctAudio: 'correct.mp3',
      incorrectAudio: 'incorrect.mp3',
    },
  });

  const makeSkillContent = (difficulties: Record<string, Activity[]>): SkillContent => ({
    skillId: 'letter-a',
    subjectId: 'letters',
    skillLabel: 'Letter A',
    difficulties,
  });

  beforeEach(() => {
    dbSpy = {
      getProgress: vi.fn(),
      saveProgress: vi.fn().mockResolvedValue(undefined),
    };
    contentSpy = {
      loadSkill: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AppDbService, useValue: dbSpy },
        { provide: ContentService, useValue: contentSpy },
      ],
    });
    service = TestBed.inject(AdaptiveService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should increment correctStreak and reset incorrectStreak on correct answer', async () => {
    const progress = makeProgress({ difficultyLevel: 2, correctStreak: 1, incorrectStreak: 2 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', true);

    expect(progress.correctStreak).toBe(2);
    expect(progress.incorrectStreak).toBe(0);
    expect(progress.difficultyLevel).toBe(2);
  });

  it('should increment incorrectStreak and reset correctStreak on incorrect answer', async () => {
    const progress = makeProgress({ difficultyLevel: 2, correctStreak: 2, incorrectStreak: 1 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', false);

    expect(progress.incorrectStreak).toBe(2);
    expect(progress.correctStreak).toBe(0);
    expect(progress.difficultyLevel).toBe(2);
  });

  it('should step difficulty up by 1 and reset correctStreak after 3 correct answers in a row below max difficulty', async () => {
    const progress = makeProgress({ difficultyLevel: 1, correctStreak: 2, incorrectStreak: 0 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', true);

    expect(progress.difficultyLevel).toBe(2);
    expect(progress.correctStreak).toBe(0);
    expect(progress.masteredAt).toBeNull();

    // Also verify at difficulty 2 -> 3
    const progress2 = makeProgress({ difficultyLevel: 2, correctStreak: 2, incorrectStreak: 0 });
    dbSpy.getProgress.mockResolvedValue(progress2);

    await service.recordAnswer('letters', 'letter-a', true);

    expect(progress2.difficultyLevel).toBe(3);
    expect(progress2.correctStreak).toBe(0);
    expect(progress2.masteredAt).toBeNull();
  });

  it('should mark skill as mastered (set masteredAt) after 3 correct answers in a row at difficulty 3', async () => {
    const progress = makeProgress({ difficultyLevel: 3, correctStreak: 2, incorrectStreak: 0 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', true);

    expect(progress.difficultyLevel).toBe(3);
    expect(progress.correctStreak).toBe(0);
    expect(progress.masteredAt).not.toBeNull();
    expect(progress.masteredAt).toBeInstanceOf(Date);
  });

  it('should step difficulty down by 1 and reset incorrectStreak after 3 incorrect answers in a row above difficulty 1', async () => {
    const progress = makeProgress({ difficultyLevel: 2, correctStreak: 0, incorrectStreak: 2 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', false);

    expect(progress.difficultyLevel).toBe(1);
    expect(progress.incorrectStreak).toBe(0);

    // Also verify at difficulty 3 -> 2
    const progress2 = makeProgress({ difficultyLevel: 3, correctStreak: 0, incorrectStreak: 2 });
    dbSpy.getProgress.mockResolvedValue(progress2);

    await service.recordAnswer('letters', 'letter-a', false);

    expect(progress2.difficultyLevel).toBe(2);
    expect(progress2.incorrectStreak).toBe(0);
  });

  it('should keep difficultyLevel at 1 (no further decrease) after 3 incorrect answers in a row already at difficulty 1', async () => {
    const progress = makeProgress({ difficultyLevel: 1, correctStreak: 0, incorrectStreak: 2 });
    dbSpy.getProgress.mockResolvedValue(progress);

    await service.recordAnswer('letters', 'letter-a', false);

    expect(progress.difficultyLevel).toBe(1);
    expect(progress.incorrectStreak).toBe(3);
  });

  it('should update lastPracticedAt and persist progress via AppDbService.saveProgress on every recordAnswer call', async () => {
    const progress = makeProgress({ lastPracticedAt: new Date(0) });
    dbSpy.getProgress.mockResolvedValue(progress);

    const before = Date.now();
    await service.recordAnswer('letters', 'letter-a', true);
    const after = Date.now();

    expect(progress.lastPracticedAt).toBeInstanceOf(Date);
    expect(progress.lastPracticedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(progress.lastPracticedAt.getTime()).toBeLessThanOrEqual(after);
    expect(dbSpy.saveProgress).toHaveBeenCalledTimes(1);
    expect(dbSpy.saveProgress).toHaveBeenCalledWith(progress);
  });

  it('should return an activity from the pool matching the current difficultyLevel in getNextActivity', async () => {
    const progress = makeProgress({ difficultyLevel: 2 });
    const activityAtLevel2 = makeActivity('level2-activity');
    const content = makeSkillContent({
      '1': [makeActivity('level1-activity')],
      '2': [activityAtLevel2],
      '3': [makeActivity('level3-activity')],
    });
    dbSpy.getProgress.mockResolvedValue(progress);
    contentSpy.loadSkill.mockResolvedValue(content);

    const result = await service.getNextActivity('letters', 'letter-a');

    expect(result).toEqual(activityAtLevel2);
  });

  it('should exclude lastActivityId from the candidate pool in getNextActivity when other activities are available', async () => {
    const progress = makeProgress({ difficultyLevel: 1 });
    const keepActivity = makeActivity('keep-me');
    const excludedActivity = makeActivity('exclude-me');
    const content = makeSkillContent({
      '1': [excludedActivity, keepActivity],
    });
    dbSpy.getProgress.mockResolvedValue(progress);
    contentSpy.loadSkill.mockResolvedValue(content);

    // Run multiple times since selection is random among the pool.
    for (let i = 0; i < 20; i++) {
      const result = await service.getNextActivity('letters', 'letter-a', 'exclude-me');
      expect(result.id).toBe('keep-me');
    }
  });
});
