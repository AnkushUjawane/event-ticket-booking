export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export interface Booking {
  id: string;
  tickets: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  canCancel: boolean;
  event: EventItem;
}
