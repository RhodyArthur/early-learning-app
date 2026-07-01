import { TestBed } from '@angular/core/testing';
import { ContentService } from './content.service';
import { SkillContent } from '../../../shared/models/activity.model';

describe('ContentService', () => {
  let service: ContentService;
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  const makeSkillContent = (subjectId: 'letters' | 'numbers' | 'feelings', skillId: string): SkillContent => ({
    skillId,
    subjectId,
    skillLabel: `${subjectId}-${skillId}-label`,
    difficulties: {
      '1': [],
    },
  });

  const mockOkResponse = (body: unknown) =>
    ({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: () => Promise.resolve(body),
    }) as Response;

  const mockNotOkResponse = (status: number, statusText: string) =>
    ({
      ok: false,
      status,
      statusText,
      json: () => Promise.resolve(undefined),
    }) as Response;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ContentService);
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch the correct JSON path for a given subject and skill', async () => {
    const content = makeSkillContent('letters', 'alphabet-a');
    fetchSpy.mockResolvedValue(mockOkResponse(content));

    await service.loadSkill('letters', 'alphabet-a');

    expect(fetchSpy).toHaveBeenCalledWith('/content/letters/alphabet-a.json');
  });

  it('should return parsed JSON as SkillContent', async () => {
    const content = makeSkillContent('numbers', 'counting-1-10');
    fetchSpy.mockResolvedValue(mockOkResponse(content));

    const result = await service.loadSkill('numbers', 'counting-1-10');

    expect(result).toEqual(content);
  });

  it('should cache skill content after the first load', async () => {
    const content = makeSkillContent('letters', 'alphabet-a');
    fetchSpy.mockResolvedValue(mockOkResponse(content));

    const first = await service.loadSkill('letters', 'alphabet-a');
    const second = await service.loadSkill('letters', 'alphabet-a');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
  });

  it('should cache separately per subjectId/skillId combination', async () => {
    const lettersContent = makeSkillContent('letters', 'alphabet-a');
    const numbersContent = makeSkillContent('numbers', 'counting-1-10');
    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      const body = url.includes('/letters/') ? lettersContent : numbersContent;
      return Promise.resolve(mockOkResponse(body));
    });

    await service.loadSkill('letters', 'alphabet-a');
    await service.loadSkill('numbers', 'counting-1-10');

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, '/content/letters/alphabet-a.json');
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/content/numbers/counting-1-10.json');
  });

  it('should throw when the fetch response is not ok', async () => {
    fetchSpy.mockResolvedValue(mockNotOkResponse(404, 'Not Found'));

    await expect(service.loadSkill('feelings', 'missing-skill')).rejects.toThrow(
      'Failed to load content for feelings/missing-skill: 404 Not Found'
    );
  });
});
