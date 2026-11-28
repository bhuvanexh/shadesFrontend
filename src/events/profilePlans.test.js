import { describe, expect, it } from 'vitest';
import { filledSections, noPlans, planTeaser } from './profilePlans';

const row = (id) => ({ _id: id });

describe('profile plans helpers', () => {
  const data = {
    visible: true,
    items: [row('a'), row('b')],
    interested: [],
    past: [row('c')],
  };

  it('keeps only the filled sections, in order', () => {
    expect(filledSections(data).map((s) => [s.title, s.rows.length])).toEqual([
      ['Going', 2],
      ['Been to', 1],
    ]);
  });

  it('builds the preview teaser without zeros', () => {
    expect(planTeaser(data)).toBe('2 going · 1 been to');
  });

  it('shows no teaser when hidden, signed out, loading or empty', () => {
    expect(planTeaser({ visible: false, items: [], interested: [], past: [] })).toBe('');
    expect(planTeaser(undefined)).toBe('');
    expect(planTeaser({ visible: true, items: [], interested: [], past: [] })).toBe('');
  });

  it('tolerates an older response without the new lists', () => {
    const old = { visible: true, items: [row('a')] };
    expect(planTeaser(old)).toBe('1 going');
    expect(noPlans({ visible: true })).toBe(true);
    expect(noPlans(old)).toBe(false);
  });
});
