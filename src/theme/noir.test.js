import { describe, expect, it } from 'vitest';
import { ACCENTS, LIGHTINGS, MAP_PALETTES, UI_TOKENS, contrast, cssVariables } from './noir';

// WCAG AA: 4.5:1 for normal text (spec §15: "Text contrast meets WCAG AA in every lighting").
const AA = 4.5;

describe('Delhi noir contrast (WCAG AA)', () => {
  for (const lighting of LIGHTINGS) {
    const t = UI_TOKENS[lighting];
    const backgrounds = {
      page: t.page,
      surface: t.surface,
      surfaceAlt: t.surfaceAlt,
      input: t.input,
    };
    const texts = {
      text: t.text,
      text2: t.text2,
      muted: t.muted,
      muted2: t.muted2,
      accentText: t.accentText,
    };
    for (const [bgName, bg] of Object.entries(backgrounds)) {
      for (const [fgName, fg] of Object.entries(texts)) {
        it(`${lighting}: ${fgName} on ${bgName} ≥ ${AA}`, () => {
          expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA);
        });
      }
    }
    it(`${lighting}: text on the pink accent button ≥ ${AA}`, () => {
      expect(contrast(t.accentInk, t.accent)).toBeGreaterThanOrEqual(AA);
    });
    it(`${lighting}: map labels readable on land`, () => {
      expect(
        contrast(MAP_PALETTES[lighting].label, MAP_PALETTES[lighting].land),
      ).toBeGreaterThanOrEqual(AA);
    });
    it(`${lighting}: place names readable on land`, () => {
      expect(
        contrast(MAP_PALETTES[lighting].place, MAP_PALETTES[lighting].land),
      ).toBeGreaterThanOrEqual(AA);
    });
    it(`${lighting}: amber event signs readable on dark sign plates`, () => {
      expect(contrast(ACCENTS.events, t.surface)).toBeGreaterThanOrEqual(AA);
    });
  }
});

describe('one palette family', () => {
  it('stays dark-leaning in every lighting, including day (no white Pop look)', () => {
    for (const lighting of LIGHTINGS) {
      expect(contrast(UI_TOKENS[lighting].page, '#000000')).toBeLessThan(1.4);
      expect(contrast(MAP_PALETTES[lighting].land, '#000000')).toBeLessThan(1.6);
    }
  });

  it('exposes the same variables for every lighting', () => {
    const keys = Object.keys(cssVariables('night')).sort();
    for (const lighting of LIGHTINGS)
      expect(Object.keys(cssVariables(lighting)).sort()).toEqual(keys);
  });
});
