import { describe, expect, it } from 'vitest';
import { shouldRetry } from './queryClient';

describe('shouldRetry', () => {
  it('never retries a 4xx answer', () => {
    expect(shouldRetry(0, { response: { status: 404 } })).toBe(false);
    expect(shouldRetry(0, { response: { status: 429 } })).toBe(false);
  });
  it('retries network errors and 5xx twice', () => {
    expect(shouldRetry(0, { code: 'ERR_NETWORK' })).toBe(true);
    expect(shouldRetry(1, { response: { status: 503 } })).toBe(true);
    expect(shouldRetry(2, { response: { status: 503 } })).toBe(false);
  });
});
