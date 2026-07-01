import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Activity, SubjectId } from '../../shared/models/activity.model';
import { AdaptiveService } from '../../core/services/adaptive/adaptive.service';
import { CountObjectsComponent } from './activity-types/count-objects/count-objects';
import { EmotionPickComponent } from './activity-types/emotion-pick/emotion-pick';
import { MatchSoundComponent } from './activity-types/match-sound/match-sound';
import { TapLetterComponent } from './activity-types/tap-letter/tap-letter';

/** Number of activities presented per session before navigating to the session-end screen. */
const SESSION_LENGTH = 5;

/** Placeholder starting skill per subject, used until a real skill-selection UI exists. */
const STARTING_SKILL: Record<SubjectId, string> = {
  letters: 'letter-sounds',
  numbers: 'counting',
  feelings: 'emotion-naming'
};

@Component({
  selector: 'app-activity-player',
  standalone: true,
  imports: [CommonModule, TapLetterComponent, MatchSoundComponent, CountObjectsComponent, EmotionPickComponent],
  templateUrl: './activity-player.html'
})
export class ActivityPlayerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private adaptive = inject(AdaptiveService);

  private subjectId!: SubjectId;
  private skillId!: string;

  readonly activity = signal<Activity | null>(null);
  readonly activitiesCompleted = signal(0);

  ngOnInit(): void {
    this.subjectId = this.route.snapshot.paramMap.get('subjectId') as SubjectId;
    this.skillId = STARTING_SKILL[this.subjectId];
    this.loadNextActivity();
  }

  onAnswered(correct: boolean): void {
    const finishedActivity = this.activity();

    this.adaptive.recordAnswer(this.subjectId, this.skillId, correct);
    this.activitiesCompleted.update(count => count + 1);

    if (this.activitiesCompleted() >= SESSION_LENGTH) {
      this.router.navigate(['/session-end']);
      return;
    }

    this.loadNextActivity(finishedActivity?.id);
  }

  private async loadNextActivity(lastActivityId?: string): Promise<void> {
    const next = await this.adaptive.getNextActivity(this.subjectId, this.skillId, lastActivityId);
    this.activity.set(next);
  }
}
