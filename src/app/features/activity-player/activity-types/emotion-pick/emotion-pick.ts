import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity } from '../../../../shared/models/activity.model';
import { AudioService } from '../../../../core/services/audio/audio.service';

/** Maps the small closed set of emotion words used in this skill area to a large, simple emoji so a non-reading child can visually distinguish choices. */
const EMOTION_EMOJI: Record<string, string> = {
  happy: '😀',
  sad: '😢',
  angry: '😠',
  surprised: '😲',
  scared: '😨',
  tired: '😴',
  proud: '😌',
  embarrassed: '😳',
  frustrated: '😤',
  excited: '🤩'
};

@Component({
  selector: 'app-emotion-pick',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './emotion-pick.html'
})
export class EmotionPickComponent implements OnInit {
  @Input() activity!: Activity;
  @Output() answered = new EventEmitter<boolean>();

  private audio = inject(AudioService);

  selectedChoice: string | null = null;
  isAnswered = false;

  ngOnInit(): void {
    this.audio.speak(this.activity.promptSpeak);
    if (this.activity['targetEmotionSpeak']) {
      setTimeout(() => this.audio.speak(this.activity['targetEmotionSpeak'] as string), 900);
    }
  }

  /** Returns the emoji for the given emotion word, or the raw word if no mapping exists. */
  emojiFor(choice: string): string {
    return EMOTION_EMOJI[choice] ?? choice;
  }

  onChoiceTap(choice: string): void {
    if (this.isAnswered) return;
    this.selectedChoice = choice;
    this.isAnswered = true;
    const correct = choice === this.activity.correctAnswer;
    if (correct) {
      this.audio.speak(this.activity.feedback.correctSpeak);
    } else {
      this.audio.speak(this.activity.feedback.incorrectSpeak);
    }
    setTimeout(() => this.answered.emit(correct), 1200);
  }

  replayPrompt(): void {
    this.audio.speak(this.activity.promptSpeak);
    if (this.activity['targetEmotionSpeak']) {
      setTimeout(() => this.audio.speak(this.activity['targetEmotionSpeak'] as string), 900);
    }
  }
}
