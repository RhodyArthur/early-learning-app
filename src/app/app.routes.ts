import { Routes } from '@angular/router';

import { HomeComponent } from './features/home/home';
import { ActivityPlayerComponent } from './features/activity-player/activity-player';
import { SessionEndComponent } from './features/session-end/session-end';
import { ParentSummaryComponent } from './features/parent-summary/parent-summary';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'activity/:subjectId', component: ActivityPlayerComponent },
  { path: 'session-end', component: SessionEndComponent },
  { path: 'parent', component: ParentSummaryComponent },
  { path: '**', redirectTo: '' }
];
