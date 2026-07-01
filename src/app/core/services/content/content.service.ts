import { Injectable } from '@angular/core';
import { SkillContent, SubjectId } from '../../../shared/models/activity.model';

/**
 * Fetches bundled activity JSON from public/content/. Fully offline — uses the
 * global fetch API against relative paths, which the Angular Service Worker
 * serves from its precached asset group. No HttpClient, no network dependency.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private cache = new Map<string, SkillContent>();

  /**
   * Loads a skill's activity content for the given subject and skill id, parsing
   * it into a SkillContent. Returns the cached copy if this skill was already
   * loaded during the current session; otherwise fetches and caches it.
   */
  async loadSkill(subjectId: SubjectId, skillId: string): Promise<SkillContent> {
    const cacheKey = `${subjectId}/${skillId}`;
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const response = await fetch(`/content/${subjectId}/${skillId}.json`);
    if (!response.ok) {
      throw new Error(`Failed to load content for ${cacheKey}: ${response.status} ${response.statusText}`);
    }

    const content = (await response.json()) as SkillContent;
    this.cache.set(cacheKey, content);
    return content;
  }
}
