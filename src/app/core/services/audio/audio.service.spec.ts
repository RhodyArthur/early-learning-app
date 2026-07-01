import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';

describe('AudioService', () => {
  let service: AudioService;
  let cancelSpy: ReturnType<typeof vi.fn>;
  let speakSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    cancelSpy = vi.fn();
    speakSpy = vi.fn();

    vi.stubGlobal('speechSynthesis', {
      cancel: cancelSpy,
      speak: speakSpy,
    });

    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      vi.fn().mockImplementation(function (this: any, text: string) {
        this.text = text;
        this.rate = 1;
        this.pitch = 1;
      })
    );

    TestBed.configureTestingModule({});
    service = TestBed.inject(AudioService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should cancel existing speech before speaking new text', () => {
    const callOrder: string[] = [];
    cancelSpy.mockImplementation(() => callOrder.push('cancel'));
    speakSpy.mockImplementation(() => callOrder.push('speak'));

    service.speak('hello');

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy).toHaveBeenCalledTimes(1);
    expect(callOrder).toEqual(['cancel', 'speak']);
  });

  it('should speak at default rate 0.85 and pitch 1.1', () => {
    service.speak('hello');

    expect(speakSpy).toHaveBeenCalledTimes(1);
    const utterance = speakSpy.mock.calls[0][0];
    expect(utterance.text).toBe('hello');
    expect(utterance.rate).toBe(0.85);
    expect(utterance.pitch).toBe(1.1);
  });

  it('should speak sounds at rate 0.6 and pitch 1.2', () => {
    const speakOnService = vi.spyOn(service, 'speak');

    service.speakSound('ah');

    expect(speakOnService).toHaveBeenCalledWith('ah', 0.6, 1.2);

    const utterance = speakSpy.mock.calls[0][0];
    expect(utterance.text).toBe('ah');
    expect(utterance.rate).toBe(0.6);
    expect(utterance.pitch).toBe(1.2);
  });

  it('should cancel speech synthesis when stop() is called', () => {
    service.stop();

    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });
});
