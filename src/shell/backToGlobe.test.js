import { beforeEach, describe, expect, it } from 'vitest';
import { globeStop, rememberGlobe } from './backToGlobe';

describe('closing a full-screen page', () => {
  beforeEach(() => rememberGlobe(''));

  it('goes to the globe as it was left', () => {
    rememberGlobe('?mode=people&shade=film');
    expect(globeStop()).toEqual([
      { pathname: '/', search: '?mode=people&shade=film' },
      { replace: true },
    ]);
  });

  it('goes to the globe when the page was opened from a link', () => {
    const [to, options] = globeStop();
    expect(to).toEqual({ pathname: '/', search: '' });
    // Never a number of steps: navigate(0) reloads the page it is on (the room's X did, Phases 47 to 55).
    expect(typeof to).not.toBe('number');
    expect(options.replace).toBe(true);
  });
});
