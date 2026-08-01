import { describe, expect, it } from 'vitest';
import { algorithms } from '@/data/algorithms';
import { lessons } from '@/data/lessons';
import { paths } from '@/data/paths';
import { nextBestAction, sortRecommended } from '@/lib/recommend';
import type { ProgressData } from '@/stores/progressStore';

function emptyProgress(): ProgressData {
  return {
    xp: 0,
    level: 1,
    streak: { current: 0, longest: 0, lastActiveISO: null, freezesLeft: 2 },
    algorithms: {},
    lessons: {},
    problems: {},
    reviewCards: {},
    quests: {},
    achievements: {},
    activity: {},
    bookmarks: [],
    activePathSlug: null,
  };
}

describe('sortRecommended', () => {
  const slugs = algorithms.map((a) => a.slug);

  it('is deterministic and preserves the slug set', () => {
    const progress = emptyProgress();
    const a = sortRecommended(slugs, progress);
    const b = sortRecommended([...slugs].reverse(), progress);
    expect(a).toEqual(b);
    expect(a).toHaveLength(slugs.length);
    expect(new Set(a).size).toBe(slugs.length);
    expect([...a].sort()).toEqual([...slugs].sort());
  });
});

describe('nextBestAction', () => {
  it('returns null for a brand-new user', () => {
    expect(nextBestAction(emptyProgress())).toBeNull();
  });

  it('prefers an unfinished lesson', () => {
    const p = emptyProgress();
    p.lessons[lessons[0]!.slug] = { completedAt: null, sectionIndex: 2, quizScore: null };
    const action = nextBestAction(p);
    expect(action?.kind).toBe('lesson');
    expect(action?.slug).toBe(lessons[0]!.slug);
    expect(action?.reason).toMatch(/section/);
  });

  it('then due review cards', () => {
    const p = emptyProgress();
    p.reviewCards[algorithms[0]!.slug] = {
      ease: 2.5,
      intervalDays: 1,
      dueISO: new Date(Date.now() - 86_400_000).toISOString(),
      reps: 1,
      lapses: 0,
    };
    expect(nextBestAction(p)?.kind).toBe('review');
  });

  it('then the next item in the active path', () => {
    const p = emptyProgress();
    p.xp = 100;
    p.activePathSlug = paths[0]!.slug;
    const action = nextBestAction(p);
    expect(action?.kind).toBe('path');
  });

  it('otherwise the weakest-category algorithm', () => {
    const p = emptyProgress();
    p.xp = 500;
    const action = nextBestAction(p);
    expect(action?.kind).toBe('algorithm');
    expect(algorithms.some((a) => a.slug === action?.slug)).toBe(true);
  });
});
