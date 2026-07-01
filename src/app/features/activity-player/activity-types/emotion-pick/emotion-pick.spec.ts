import { TestBed } from '@angular/core/testing';
import { EmotionPickComponent } from './emotion-pick';
import { AudioService } from '../../../../core/services/audio/audio.service';
import { Activity } from '../../../../shared/models/activity.model';

describe('EmotionPickComponent', () => {
  let audioSpy: { speak: ReturnType<typeof vi.fn>; speakSound: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };

  const makeActivity = (): Activity => ({
    id: 'emotion-pick-1',
    type: 'emotion-pick',
    promptSpeak: 'How does this child feel?',
    correctAnswer: 'happy',
    choices: ['happy', 'sad'],
    feedback: {
      correctSpeak: 'Great job!',
      incorrectSpeak: 'Try again',
    },
    targetEmotionSpeak: 'happy',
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
    const fixture = TestBed.createComponent(EmotionPickComponent);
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

    component.onChoiceTap('happy');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should emit answered(false) after the delay when an incorrect choice is tapped', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('sad');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(false);
  });

  it('should only emit once when tapped twice before the timer resolves (double-tap guard)', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('happy');
    component.onChoiceTap('sad');

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
    expect(component.selectedChoice).toBe('happy');
  });

  it('should speak the prompt and the target emotion on init', () => {
    createComponent(makeActivity());

    expect(audioSpy.speak).toHaveBeenCalledWith('How does this child feel?');

    vi.advanceTimersByTime(900);
    expect(audioSpy.speak).toHaveBeenCalledWith('happy');
  });

  it('should map known emotion words to emoji via emojiFor, and fall back to the raw word otherwise', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;

    expect(component.emojiFor('happy')).toBe('😀');
    expect(component.emojiFor('sad')).toBe('😢');
    expect(component.emojiFor('unknown-emotion')).toBe('unknown-emotion');
  });
});
