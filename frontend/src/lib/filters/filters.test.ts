import { emptyFilters, hasActiveFilters, toSearchParams } from './filters';

describe('hasActiveFilters', () => {
  it('is false for the empty form', () => {
    expect(hasActiveFilters(emptyFilters)).toBe(false);
  });

  it('ignores whitespace-only values', () => {
    expect(hasActiveFilters({ ...emptyFilters, name: '   ' })).toBe(false);
  });

  it('is true when any filter has a value', () => {
    expect(hasActiveFilters({ ...emptyFilters, category: 'sports' })).toBe(true);
  });
});

describe('toSearchParams', () => {
  it('omits empty filters', () => {
    expect(toSearchParams(emptyFilters)).toEqual({});
  });

  it('trims text values', () => {
    expect(toSearchParams({ ...emptyFilters, name: '  jazz ', venue: ' blue hall' })).toEqual({
      name: 'jazz',
      venue: 'blue hall',
    });
  });

  it('passes category and price range through', () => {
    expect(toSearchParams({ ...emptyFilters, category: 'sports', minPrice: '100', maxPrice: '500' })).toEqual({
      category: 'sports',
      minPrice: '100',
      maxPrice: '500',
    });
  });

  it('turns the date range into the start of the first day and the end of the last day', () => {
    const params = toSearchParams({ ...emptyFilters, from: '2027-01-15', to: '2027-01-20' });
    expect(params.from).toBe(new Date(2027, 0, 15, 0, 0, 0, 0).toISOString());
    expect(params.to).toBe(new Date(2027, 0, 20, 23, 59, 59, 999).toISOString());
  });
});
