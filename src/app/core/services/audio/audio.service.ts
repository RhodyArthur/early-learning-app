import { Injectable } from '@angular/core';

/** Handles all audio using the Web Speech API — no audio files or file paths involved. */
@Injectable({ providedIn: 'root' })
export class AudioService {

  /**
   * Speaks the given text using the device text-to-speech engine.
   * Cancels any currently playing speech before starting.
   */
  speak(text: string, rate = 0.85, pitch = 1.1): void {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }

  /**
   * Speaks a single phonics sound at a slower rate so individual letter
   * and number sounds are clear to a young child.
   */
  speakSound(sound: string): void {
    this.speak(sound, 0.6, 1.2);
  }

  /** Stops any currently playing speech immediately. */
  stop(): void {
    speechSynthesis.cancel();
  }
}
