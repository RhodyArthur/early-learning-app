import { Component, Input, Output, EventEmitter, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity } from '../../../../shared/models/activity.model';
import { AudioService } from '../../../../core/services/audio/audio.service';

@Component({
  selector: 'app-count-objects',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './count-objects.html'
})
export class CountObjectsComponent implements OnInit {
  @Input() activity!: Activity;
  @Output() answered = new EventEmitter<boolean>();

  private audio = inject(AudioService);

  selectedChoice: string | null = null;
  isAnswered = false;

  ngOnInit(): void {
    this.audio.speak(this.activity.promptSpeak);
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
  }
}
