import { z } from 'zod';

const startsAtField = z.coerce.date({ message: 'A valid date and time is required' });

const eventFields = {
  code: z
    .string({ message: 'Event code is required' })
    .trim()
    .min(1, 'Event code is required')
    .max(40, 'Event code is too long'),
  name: z.string({ message: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ message: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z.string({ message: 'Category is required' }).trim().toLowerCase().min(1, 'Category is required'),
  price: z
    .number({ message: 'Price must be a number' })
    .min(0, 'Price cannot be negative')
    .max(99999999.99, 'Price is too large'),
  seatsAvailable: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(1000000, 'Too many seats'),
  startsAt: startsAtField.refine((date) => date.getTime() > Date.now(), 'Event must start in the future'),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, 'At least one field is required');

export const searchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    from: z.coerce.date({ message: 'from must be a valid date' }).optional(),
    to: z.coerce.date({ message: 'to must be a valid date' }).optional(),
    minPrice: z.coerce
      .number({ message: 'minPrice must be a number' })
      .min(0, 'minPrice cannot be negative')
      .optional(),
    maxPrice: z.coerce
      .number({ message: 'maxPrice must be a number' })
      .min(0, 'maxPrice cannot be negative')
      .optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, 'from must not be after to')
  .refine(
    (query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice,
    'minPrice must not exceed maxPrice',
  );

export const addSeatsSchema = z.object({
  seats: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1')
    .max(1000000, 'Too many seats'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchFilters = z.infer<typeof searchSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
