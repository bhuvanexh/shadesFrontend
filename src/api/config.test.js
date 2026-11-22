import { describe, expect, it, vi } from 'vitest';

// The module imports the axios client (which pulls in the Redux store); the helper under
// test does not need it.
vi.mock('../redux/axiosClient', () => ({ default: {} }));

const { FEATURE_DEFAULTS, normaliseFeatures } = await import('./config');

describe('normaliseFeatures', () => {
  it('reads every flag as false before the server answers', () => {
    expect(normaliseFeatures(undefined)).toEqual(FEATURE_DEFAULTS);
  });

  it('turns a flag on only for a real true', () => {
    const flags = normaliseFeatures({ baseChat: true, chat1to1: 'true', pasteImport: 1 });
    expect(flags.baseChat).toBe(true);
    expect(flags.chat1to1).toBe(false);
    expect(flags.pasteImport).toBe(false);
  });

  it('ignores flags the client does not know', () => {
    expect(Object.keys(normaliseFeatures({ somethingNew: true }))).toEqual(
      Object.keys(FEATURE_DEFAULTS),
    );
  });
});
