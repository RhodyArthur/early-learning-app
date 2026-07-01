import { TestBed } from '@angular/core/testing';
import { MatchSoundComponent } from './match-sound';
import { AudioService } from '../../../../core/services/audio/audio.service';
import { Activity } from '../../../../shared/models/activity.model';

describe('MatchSoundComponent', () => {
  let audioSpy: { speak: ReturnType<typeof vi.fn>; speakSound: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };

  const makeActivity = (): Activity => ({
    id: 'match-sound-1',
    type: 'rhyme-pick',
    promptSpeak: 'Which word rhymes with cat?',
    correctAnswer: 'hat',
    choices: ['hat', 'dog'],
    feedback: {
      correctSpeak: 'Great job!',
      incorrectSpeak: 'Try again',
    },
    targetWordSpeak: 'cat',
  });

  beforeEach(() => {
    vi.useFakeTimers();
    audioSpy = {
      speak: vi.fn(),
      speakSound: vi.fn(),
      stop: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: AudioService, useValue: audioSpy }],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const createComponent = (activity: Activity) => {
    const fixture = TestBed.createComponent(MatchSoundComponent);
    fixture.componentInstance.activity = activity;
    fixture.detectChanges(); // triggers ngOnInit
    return fixture;
  };

  it('should be created', () => {
    const fixture = createComponent(makeActivity());
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should emit answered(true) after the delay when the correct choice is tapped', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('hat');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should emit answered(false) after the delay when an incorrect choice is tapped', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('dog');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(false);
  });

  it('should only emit once when tapped twice before the timer resolves (double-tap guard)', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('hat');
    component.onChoiceTap('dog');

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
    expect(component.selectedChoice).toBe('hat');
  });

  it('should speak the prompt and the target word on init', () => {
    createComponent(makeActivity());

    expect(audioSpy.speak).toHaveBeenCalledWith('Which word rhymes with cat?');

    vi.advanceTimersByTime(900);
    expect(audioSpy.speak).toHaveBeenCalledWith('cat');
  });
});
