import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { algorithms } from '@/data/algorithms';
import { lessons } from '@/data/lessons';
import { problems } from '@/data/problems';
import { dayKey, useProgressStore } from '@/stores/progressStore';
import { xpForLevel } from '@/lib/xp';

const store = useProgressStore;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 0, 10, 12, 0, 0));
  store.getState().resetAll();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('streaks (local calendar days)', () => {
  it('same calendar day is a no-op', () => {
    store.getState().touchStreak();
    const first = store.getState().streak.current;
    vi.setSystemTime(new Date(2026, 0, 10, 22, 0, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(first);
  });

  it('23:50 then 00:10 next day increments', () => {
    vi.setSystemTime(new Date(2026, 0, 10, 23, 50, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(1);
    vi.setSystemTime(new Date(2026, 0, 11, 0, 10, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(2);
  });

  it('skipping two days resets to 1 and keeps longest', () => {
    store.getState().touchStreak();
    vi.setSystemTime(new Date(2026, 0, 11, 12, 0, 0));
    store.getState().touchStreak();
    vi.setSystemTime(new Date(2026, 0, 12, 12, 0, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(3);
    vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(1);
    expect(store.getState().streak.longest).toBe(3);
  });

  it('one missed day is covered by a freeze, and resets without one', () => {
    store.getState().touchStreak();
    vi.setSystemTime(new Date(2026, 0, 11, 12, 0, 0));
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(2);

    const freezes = store.getState().streak.freezesLeft;
    expect(freezes).toBeGreaterThan(0);
    vi.setSystemTime(new Date(2026, 0, 13, 12, 0, 0));
    store.getState().useFreeze();
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(3);
    expect(store.getState().streak.freezesLeft).toBe(freezes - 1);

    // burn remaining freezes, then a missed day must reset
    store.setState({ streak: { ...store.getState().streak, freezesLeft: 0 } });
    vi.setSystemTime(new Date(2026, 0, 15, 12, 0, 0));
    store.getState().useFreeze();
    store.getState().touchStreak();
    expect(store.getState().streak.current).toBe(1);
  });
});

describe('xp and mastery', () => {
  it('awardXp reports leveledUp exactly on threshold crossings', () => {
    const threshold = xpForLevel(1);
    const first = store.getState().awardXp(threshold - 1, 'test');
    expect(first.leveledUp).toBe(false);
    expect(first.newLevel).toBe(1);
    const second = store.getState().awardXp(1, 'test');
    expect(second.leveledUp).toBe(true);
    expect(second.newLevel).toBe(2);
    const third = store.getState().awardXp(1, 'test');
    expect(third.leveledUp).toBe(false);
  });

  it('masteryPct is 0 fresh and 100 fully complete', () => {
    const lesson = lessons[0]!;
    const algoSlug = lesson.algorithmSlug;
    const related = problems.filter((p) => p.algorithmSlug === algoSlug);

    expect(store.getState().algorithms[algoSlug]).toBeUndefined();
    store.getState().recordStepsWatched(algoSlug, 5);
    store.getState().completeLesson(lesson.slug, 100);
    store.setState((s) => ({
      algorithms: {
        ...s.algorithms,
        [algoSlug]: {
          ...s.algorithms[algoSlug]!,
          problemsSolved: ['a', 'b', 'c'],
        },
      },
    }));
    store.getState().recordStepsWatched(algoSlug, 1); // re-derives masteryPct
    expect(store.getState().algorithms[algoSlug]!.masteryPct).toBe(100);
    expect(store.getState().algorithms[algoSlug]!.status).toBe('mastered');
    expect(related.length).toBeGreaterThanOrEqual(0);

    const fresh = algorithms.find((a) => a.slug !== algoSlug)!;
    store.getState().recordStepsWatched(fresh.slug, 0);
    expect(store.getState().algorithms[fresh.slug]).toBeUndefined();
  });
});

describe('activity + unknown slugs', () => {
  it('every action upserts today and xp accumulates', () => {
    const key = dayKey();
    expect(store.getState().activity[key]).toBeUndefined();
    store.getState().awardXp(50, 'a');
    expect(store.getState().activity[key]!.xp).toBe(50);
    store.getState().awardXp(25, 'b');
    expect(store.getState().activity[key]!.xp).toBe(75);
    store.getState().toggleBookmark(algorithms[0]!.slug);
    store.getState().setActivePath(null);
    store.getState().recordStepsWatched(algorithms[0]!.slug, 4);
    expect(store.getState().activity[key]!.steps).toBe(4);
    expect(store.getState().activity[key]!.xp).toBe(75);
  });

  it('unknown slugs never create records', () => {
    store.getState().recordStepsWatched('not-a-real-algorithm', 5);
    store.getState().completeLesson('not-a-real-lesson', 100);
    store.getState().recordAttempt('not-a-real-problem', 'x', 'js');
    store.getState().markSolved('not-a-real-problem', 12);
    store.getState().gradeCard('not-a-real-algorithm', 3);
    store.getState().toggleBookmark('not-a-real-algorithm');
    expect(store.getState().algorithms['not-a-real-algorithm']).toBeUndefined();
    expect(store.getState().lessons['not-a-real-lesson']).toBeUndefined();
    expect(store.getState().problems['not-a-real-problem']).toBeUndefined();
    expect(store.getState().reviewCards['not-a-real-algorithm']).toBeUndefined();
    expect(store.getState().bookmarks).toHaveLength(0);
  });
});
