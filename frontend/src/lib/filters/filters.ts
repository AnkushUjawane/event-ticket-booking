import type { SearchParams } from '../../api';

export interface FilterValues {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const emptyFilters: FilterValues = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export const hasActiveFilters = (filters: FilterValues) => Object.values(filters).some((value) => value.trim() !== '');

export const toSearchParams = (filters: FilterValues): SearchParams => {
  const params: SearchParams = {};
  (['name', 'venue', 'category', 'minPrice', 'maxPrice'] as const).forEach((key) => {
    const value = filters[key].trim();
    if (value) params[key] = value;
  });
  if (filters.from) params.from = new Date(`${filters.from}T00:00:00`).toISOString();
  if (filters.to) params.to = new Date(`${filters.to}T23:59:59.999`).toISOString();
  return params;
};
