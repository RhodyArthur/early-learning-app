import { TestBed } from '@angular/core/testing';
import Dexie from 'dexie';
import { AppDbService, SessionLog } from './app-db.service';

describe('AppDbService', () => {
  let service: AppDbService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AppDbService);
  });

  afterEach(async () => {
    // The Dexie instance backing AppDbService is a singleton keyed to a fixed
    // database name ('EarlyLearningDb'), so state must be wiped between tests
    // to keep them isolated.
    await Dexie.delete('EarlyLearningDb');
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should create and persist a default SkillProgress row when none exists', async () => {
    const before = Date.now();
    const progress = await service.getProgress('letters', 'letter-a');
    const after = Date.now();

    expect(progress.id).toBeDefined();
    expect(progress.subjectId).toBe('letters');
    expect(progress.skillId).toBe('letter-a');
    expect(progress.difficultyLevel).toBe(1);
    expect(progress.correctStreak).toBe(0);
    expect(progress.incorrectStreak).toBe(0);
    expect(progress.masteredAt).toBeNull();
    expect(progress.lastPracticedAt).toBeInstanceOf(Date);
    expect(progress.lastPracticedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(progress.lastPracticedAt.getTime()).toBeLessThanOrEqual(after);

    // Confirm it was actually persisted, not just returned in memory.
    const reread = await service.getProgress('letters', 'letter-a');
    expect(reread.id).toBe(progress.id);
  });

  it('should return the existing SkillProgress row when one already exists', async () => {
    const first = await service.getProgress('numbers', 'count-to-5');

    // Mutate the row so we can prove the second call returns THIS row
    // rather than creating a fresh default one.
    await service.saveProgress({
      ...first,
      difficultyLevel: 2,
      correctStreak: 3
    });

    const second = await service.getProgress('numbers', 'count-to-5');

    expect(second.id).toBe(first.id);
    expect(second.difficultyLevel).toBe(2);
    expect(second.correctStreak).toBe(3);

    const all = await service.getSessionLogs();
    expect(all).toEqual([]); // sanity: unrelated table untouched

    const progressCountCheck = await service.getProgress('numbers', 'count-to-5');
    expect(progressCountCheck.id).toBe(first.id);
  });

  it('should upsert a SkillProgress row', async () => {
    await service.saveProgress({
      subjectId: 'feelings',
      skillId: 'happy-sad',
      difficultyLevel: 1,
      correctStreak: 0,
      incorrectStreak: 0,
      masteredAt: null,
      lastPracticedAt: new Date()
    });

    const created = await service.getProgress('feelings', 'happy-sad');
    expect(created.difficultyLevel).toBe(1);

    await service.saveProgress({
      ...created,
      difficultyLevel: 3,
      correctStreak: 5,
      masteredAt: new Date()
    });

    const updated = await service.getProgress('feelings', 'happy-sad');
    expect(updated.id).toBe(created.id);
    expect(updated.difficultyLevel).toBe(3);
    expect(updated.correctStreak).toBe(5);
    expect(updated.masteredAt).not.toBeNull();
  });

  it('should add a new SessionLog row and return its id', async () => {
    const log: Omit<SessionLog, 'id'> = {
      date: new Date(),
      subjectId: 'letters',
      skillsPracticed: ['letter-a', 'letter-b'],
      activitiesCompleted: 2,
      durationSeconds: 120
    };

    const id = await service.addSessionLog(log);

    expect(typeof id).toBe('number');

    const logs = await service.getSessionLogs();
    expect(logs.length).toBe(1);
    expect(logs[0].id).toBe(id);
    expect(logs[0].subjectId).toBe('letters');
    expect(logs[0].skillsPracticed).toEqual(['letter-a', 'letter-b']);
    expect(logs[0].activitiesCompleted).toBe(2);
    expect(logs[0].durationSeconds).toBe(120);
  });

  it('should update an existing SessionLog row', async () => {
    const id = await service.addSessionLog({
      date: new Date(),
      subjectId: 'numbers',
      skillsPracticed: ['count-to-5'],
      activitiesCompleted: 1,
      durationSeconds: 60
    });

    await service.updateSessionLog(id, {
      activitiesCompleted: 4,
      durationSeconds: 240
    });

    const [updated] = await service.getSessionLogs('numbers');
    expect(updated.id).toBe(id);
    expect(updated.activitiesCompleted).toBe(4);
    expect(updated.durationSeconds).toBe(240);
    // Untouched fields should survive the partial patch.
    expect(updated.skillsPracticed).toEqual(['count-to-5']);
  });

  it('should return all session logs when no subjectId is given', async () => {
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'letters',
      skillsPracticed: ['letter-a'],
      activitiesCompleted: 1,
      durationSeconds: 30
    });
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'numbers',
      skillsPracticed: ['count-to-5'],
      activitiesCompleted: 1,
      durationSeconds: 45
    });
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'feelings',
      skillsPracticed: ['happy-sad'],
      activitiesCompleted: 1,
      durationSeconds: 50
    });

    const all = await service.getSessionLogs();

    expect(all.length).toBe(3);
    expect(all.map((l) => l.subjectId).sort()).toEqual(['feelings', 'letters', 'numbers']);
  });

  it('should return only matching session logs when a subjectId is given', async () => {
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'letters',
      skillsPracticed: ['letter-a'],
      activitiesCompleted: 1,
      durationSeconds: 30
    });
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'letters',
      skillsPracticed: ['letter-b'],
      activitiesCompleted: 1,
      durationSeconds: 35
    });
    await service.addSessionLog({
      date: new Date(),
      subjectId: 'numbers',
      skillsPracticed: ['count-to-5'],
      activitiesCompleted: 1,
      durationSeconds: 45
    });

    const lettersOnly = await service.getSessionLogs('letters');

    expect(lettersOnly.length).toBe(2);
    expect(lettersOnly.every((l) => l.subjectId === 'letters')).toBe(true);
  });
});
