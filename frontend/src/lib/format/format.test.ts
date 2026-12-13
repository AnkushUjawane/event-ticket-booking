import { formatDateTime, formatPrice } from './format';

describe('formatPrice', () => {
  it('formats whole rupee amounts without decimals', () => {
    expect(formatPrice(1800)).toBe('₹1,800');
  });

  it('keeps two decimals for fractional amounts', () => {
    expect(formatPrice(25.5)).toBe('₹25.50');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('₹0');
  });
});

describe('formatDateTime', () => {
  it('shows day, month, year and time', () => {
    const iso = new Date(2027, 0, 15, 19, 30).toISOString();
    const text = formatDateTime(iso);
    expect(text).toMatch(/15 Jan 2027/);
    expect(text).toMatch(/7:30\s?pm/i);
  });
});
