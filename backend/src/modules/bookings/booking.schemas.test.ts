import { bookSchema } from './booking.schemas';

describe('bookSchema', () => {
  it.each([[1], [2], [250]])('accepts %p tickets', (tickets) => {
    expect(bookSchema.parse({ tickets })).toEqual({ tickets });
  });

  it.each([[0], [-2], [1.5], ['2'], [null], [undefined]])('rejects %p with a clear message', (tickets) => {
    const result = bookSchema.safeParse({ tickets });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/tickets must be a whole number of at least 1/i);
  });
});
