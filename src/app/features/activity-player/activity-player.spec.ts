import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { ActivityPlayerComponent } from './activity-player';
import { AdaptiveService } from '../../core/services/adaptive/adaptive.service';
import { AudioService } from '../../core/services/audio/audio.service';
import { Activity } from '../../shared/models/activity.model';

describe('ActivityPlayerComponent', () => {
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };
  let adaptiveSpy: {
    getNextActivity: ReturnType<typeof vi.fn>;
    recordAnswer: ReturnType<typeof vi.fn>;
  };
  let audioSpy: { speak: ReturnType<typeof vi.fn>; speakSound: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };
  let activatedRouteStub: { snapshot: { paramMap: { get: ReturnType<typeof vi.fn> } } };

  const makeActivity = (id: string): Activity => ({
    id,
    type: 'tap-letter',
    promptSpeak: `prompt-${id}`,
    correctAnswer: 'a',
    choices: ['a', 'b'],
    feedback: {
      correctSpeak: 'Great job!',
      incorrectSpeak: 'Try again',
    },
  });

  const createComponent = async () => {
    const fixture = TestBed.createComponent(ActivityPlayerComponent);
    fixture.detectChanges(); // triggers ngOnInit -> loadNextActivity (async)
    await fixture.whenStable();
    return fixture;
  };

  beforeEach(() => {
    let activityCounter = 0;
    routerSpy = { navigate: vi.fn() };
    adaptiveSpy = {
      getNextActivity: vi.fn().mockImplementation(() => {
        activityCounter += 1;
        return Promise.resolve(makeActivity(`activity-${activityCounter}`));
      }),
      recordAnswer: vi.fn().mockResolvedValue(undefined),
    };
    audioSpy = {
      speak: vi.fn(),
      speakSound: vi.fn(),
      stop: vi.fn(),
    };
    activatedRouteStub = {
      snapshot: {
        paramMap: {
          get: vi.fn().mockReturnValue('letters'),
        },
      },
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: activatedRouteStub },
        { provide: Router, useValue: routerSpy },
        { provide: AdaptiveService, useValue: adaptiveSpy },
        { provide: AudioService, useValue: audioSpy },
      ],
    });
  });

  it('should be created and load the first activity from AdaptiveService on init', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    expect(component).toBeTruthy();
    expect(adaptiveSpy.getNextActivity).toHaveBeenCalledTimes(1);
    expect(adaptiveSpy.getNextActivity).toHaveBeenCalledWith('letters', 'letter-sounds', undefined);
    expect(component.activity()).toEqual(expect.objectContaining({ id: 'activity-1' }));
  });

  it('should not navigate to session-end before the 5th answered activity', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    for (let i = 0; i < 4; i++) {
      component.onAnswered(true);
      await fixture.whenStable();
    }

    expect(routerSpy.navigate).not.toHaveBeenCalled();
    expect(component.activitiesCompleted()).toBe(4);
  });

  it('should navigate to /session-end only after the 5th answered activity in the session', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    for (let i = 0; i < 5; i++) {
      expect(routerSpy.navigate).not.toHaveBeenCalled();
      component.onAnswered(true);
      await fixture.whenStable();
    }

    expect(routerSpy.navigate).toHaveBeenCalledTimes(1);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/session-end']);
    expect(component.activitiesCompleted()).toBe(5);
  });

  it('should call AdaptiveService.recordAnswer with the correct subjectId, skillId and correctness on each answer', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    component.onAnswered(true);
    await fixture.whenStable();
    component.onAnswered(false);
    await fixture.whenStable();

    expect(adaptiveSpy.recordAnswer).toHaveBeenNthCalledWith(1, 'letters', 'letter-sounds', true);
    expect(adaptiveSpy.recordAnswer).toHaveBeenNthCalledWith(2, 'letters', 'letter-sounds', false);
    expect(adaptiveSpy.recordAnswer).toHaveBeenCalledTimes(2);
  });

  it('should load a new activity via getNextActivity after each answer until the session ends', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    // One call already made during ngOnInit.
    expect(adaptiveSpy.getNextActivity).toHaveBeenCalledTimes(1);

    for (let i = 0; i < 4; i++) {
      component.onAnswered(true);
      await fixture.whenStable();
    }

    // 4 more answers -> 4 more loads (activities 2 through 5 loaded).
    expect(adaptiveSpy.getNextActivity).toHaveBeenCalledTimes(5);
    expect(component.activity()).toEqual(expect.objectContaining({ id: 'activity-5' }));

    // The 5th (final) answer should end the session without loading a 6th activity.
    component.onAnswered(true);
    await fixture.whenStable();

    expect(adaptiveSpy.getNextActivity).toHaveBeenCalledTimes(5);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/session-end']);
  });

  it('should pass the id of the just-finished activity as lastActivityId when loading the next one', async () => {
    const fixture = await createComponent();
    const component = fixture.componentInstance;

    component.onAnswered(true);
    await fixture.whenStable();

    expect(adaptiveSpy.getNextActivity).toHaveBeenNthCalledWith(2, 'letters', 'letter-sounds', 'activity-1');
  });
});
