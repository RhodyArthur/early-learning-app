import { TestBed } from '@angular/core/testing';
import { CountObjectsComponent } from './count-objects';
import { AudioService } from '../../../../core/services/audio/audio.service';
import { Activity } from '../../../../shared/models/activity.model';

describe('CountObjectsComponent', () => {
  let audioSpy: { speak: ReturnType<typeof vi.fn>; speakSound: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> };

  const makeActivity = (): Activity => ({
    id: 'count-objects-1',
    type: 'count-objects',
    promptSpeak: 'How many apples do you see?',
    correctAnswer: '3',
    choices: ['2', '3'],
    feedback: {
      correctSpeak: 'Great job!',
      incorrectSpeak: 'Try again',
    },
    objectImage: 'apple.svg',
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
    const fixture = TestBed.createComponent(CountObjectsComponent);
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

    component.onChoiceTap('3');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
  });

  it('should emit answered(false) after the delay when an incorrect choice is tapped', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('2');
    expect(emitSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(false);
  });

  it('should only emit once when tapped twice before the timer resolves (double-tap guard)', () => {
    const fixture = createComponent(makeActivity());
    const component = fixture.componentInstance;
    const emitSpy = vi.spyOn(component.answered, 'emit');

    component.onChoiceTap('3');
    component.onChoiceTap('2');

    vi.advanceTimersByTime(1200);

    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(true);
    expect(component.selectedChoice).toBe('3');
  });

  it('should speak the prompt on init', () => {
    createComponent(makeActivity());

    expect(audioSpy.speak).toHaveBeenCalledWith('How many apples do you see?');
    expect(audioSpy.speak).toHaveBeenCalledTimes(1);
  });
});
