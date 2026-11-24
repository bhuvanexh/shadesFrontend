import { describe, expect, it } from 'vitest';
import { typesLabel } from './typesLabel';

describe('typesLabel', () => {
  it('names nothing, one, or the first plus a count', () => {
    expect(typesLabel([])).toBe('All types');
    expect(typesLabel([{ emoji: '🎸', name: 'Music' }])).toBe('🎸 Music');
    expect(
      typesLabel([
        { emoji: '🎸', name: 'Music' },
        { emoji: '🎤', name: 'Comedy' },
        { name: 'Walks' },
      ]),
    ).toBe('🎸 Music + 2');
  });
});
