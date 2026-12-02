import { describe, expect, it } from 'vitest';
import { priceLabel, trimPrice } from '../../events/format';

describe('price text', () => {
  it('trims long text to one short line and leaves short text alone', () => {
    expect(trimPrice('Monthly pass ₹399')).toBe('Monthly pass ₹399');
    const long = 'Monthly pass ₹399 · day pass ₹150 · first game free';
    expect(trimPrice(long).length).toBe(24);
    expect(trimPrice(long).endsWith('…')).toBe(true);
  });
  it('the note wins over the plain label', () => {
    expect(priceLabel('paid', 500)).toBe('₹500');
    expect(priceLabel('paid', null, 'Monthly pass ₹399')).toBe('Monthly pass ₹399');
    expect(priceLabel('unknown', null)).toBeNull();
  });
});
