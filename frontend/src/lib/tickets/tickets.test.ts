import { clampTickets } from './tickets';

describe('clampTickets', () => {
  it.each([
    [3, 5, 3],
    [0, 5, 1],
    [-4, 5, 1],
    [99, 5, 5],
    [2.7, 5, 2],
    [Number.NaN, 5, 1],
    [3, 0, 1],
  ])('clamp(%p, max %p) = %p', (value, max, expected) => {
    expect(clampTickets(value, max)).toBe(expected);
  });
});
