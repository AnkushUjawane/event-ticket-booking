import { z } from 'zod';
import { addSeatsSchema, createEventSchema, searchSchema, updateEventSchema } from './event.schemas';

const DAY = 86400000;
const future = () => new Date(Date.now() + DAY).toISOString();
const past = () => new Date(Date.now() - DAY).toISOString();

const validEvent = () => ({
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: future(),
  price: 50,
  seatsAvailable: 10,
});

const failedFields = (schema: z.ZodType, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0] ?? 'body'));
};

const firstMessage = (schema: z.ZodType, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? '' : result.error.issues[0].message;
};

describe('createEventSchema', () => {
  it('accepts a complete event', () => {
    expect(createEventSchema.safeParse(validEvent()).success).toBe(true);
  });

  it('accepts a free event with no seats yet', () => {
    expect(createEventSchema.safeParse({ ...validEvent(), price: 0, seatsAvailable: 0 }).success).toBe(true);
  });

  it('trims text and lower-cases the category', () => {
    const parsed = createEventSchema.parse({
      ...validEvent(),
      code: ' EVT-1 ',
      name: ' Rock Night ',
      category: ' CONCERT ',
    });
    expect(parsed).toMatchObject({ code: 'EVT-1', name: 'Rock Night', category: 'concert' });
  });

  it('turns the date string into a Date', () => {
    expect(createEventSchema.parse(validEvent()).startsAt).toBeInstanceOf(Date);
  });

  it.each([
    ['missing code', { code: undefined }, 'code'],
    ['blank name', { name: '   ' }, 'name'],
    ['missing venue', { venue: undefined }, 'venue'],
    ['missing category', { category: undefined }, 'category'],
    ['negative price', { price: -1 }, 'price'],
    ['price as text', { price: 'free' }, 'price'],
    ['price too large', { price: 1e12 }, 'price'],
    ['negative seats', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ['missing date', { startsAt: undefined }, 'startsAt'],
    ['invalid date', { startsAt: 'not-a-date' }, 'startsAt'],
  ])('rejects %s', (_label, override, field) => {
    expect(failedFields(createEventSchema, { ...validEvent(), ...override })).toContain(field);
  });

  it('rejects a date in the past with a clear message', () => {
    expect(firstMessage(createEventSchema, { ...validEvent(), startsAt: past() })).toMatch(/future/i);
  });
});

describe('updateEventSchema', () => {
  it('accepts a single field', () => {
    expect(updateEventSchema.parse({ name: ' Renamed ' })).toEqual({ name: 'Renamed' });
  });

  it('rejects an empty update', () => {
    expect(firstMessage(updateEventSchema, {})).toMatch(/at least one field/i);
  });

  it.each([
    ['negative price', { price: -1 }, 'price'],
    ['negative seats', { seatsAvailable: -1 }, 'seatsAvailable'],
    ['blank name', { name: '' }, 'name'],
    ['date in the past', { startsAt: past() }, 'startsAt'],
  ])('rejects %s', (_label, input, field) => {
    expect(failedFields(updateEventSchema, input)).toContain(field);
  });
});

describe('searchSchema', () => {
  it('accepts no filters at all', () => {
    expect(searchSchema.safeParse({}).success).toBe(true);
  });

  it('coerces numbers and dates from query strings', () => {
    const parsed = searchSchema.parse({
      minPrice: '10',
      maxPrice: '99.5',
      from: '2027-01-01T00:00:00.000Z',
      to: '2027-02-01T00:00:00.000Z',
    });
    expect(parsed.minPrice).toBe(10);
    expect(parsed.maxPrice).toBe(99.5);
    expect(parsed.from).toBeInstanceOf(Date);
    expect(parsed.to).toBeInstanceOf(Date);
  });

  it('accepts equal price bounds', () => {
    expect(searchSchema.safeParse({ minPrice: '50', maxPrice: '50' }).success).toBe(true);
  });

  it.each([
    ['non-numeric minPrice', { minPrice: 'abc' }, 'minPrice'],
    ['negative maxPrice', { maxPrice: '-5' }, 'maxPrice'],
    ['invalid from date', { from: 'yesterday-ish' }, 'from'],
    ['invalid to date', { to: 'tomorrow-ish' }, 'to'],
    ['a repeated parameter', { name: ['a', 'b'] }, 'name'],
  ])('rejects %s', (_label, input, field) => {
    expect(failedFields(searchSchema, input)).toContain(field);
  });

  it('rejects a start date after the end date', () => {
    expect(firstMessage(searchSchema, { from: '2027-03-01T00:00:00.000Z', to: '2027-02-01T00:00:00.000Z' })).toMatch(
      /from must not be after to/i,
    );
  });

  it('rejects a minimum price above the maximum', () => {
    expect(firstMessage(searchSchema, { minPrice: '100', maxPrice: '10' })).toMatch(
      /minPrice must not exceed maxPrice/i,
    );
  });
});

describe('addSeatsSchema', () => {
  it.each([[1], [25], [1000000]])('accepts %p seats', (seats) => {
    expect(addSeatsSchema.parse({ seats })).toEqual({ seats });
  });

  it.each([[0], [-5], [2.5], ['x'], [undefined], [1000001]])('rejects %p', (seats) => {
    expect(failedFields(addSeatsSchema, { seats })).toContain('seats');
  });
});
