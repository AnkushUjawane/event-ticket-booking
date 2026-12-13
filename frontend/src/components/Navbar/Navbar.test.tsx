import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { User } from '../../types';
import { Navbar } from './Navbar';

const renderNavbar = (user: User | null, onLogout = vi.fn()) => {
  render(
    <MemoryRouter>
      <Navbar user={user} onLogout={onLogout} />
    </MemoryRouter>,
  );
  return onLogout;
};

const person = (role: User['role']): User => ({ id: 'u1', name: 'Asha Patil', email: 'asha@example.com', role });

describe('Navbar', () => {
  it('shows login and sign up links to guests', () => {
    renderNavbar(null);
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument();
  });

  it('shows bookings and the user name to signed-in users, without the admin link', () => {
    renderNavbar(person('USER'));
    expect(screen.getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings');
    expect(screen.getByText('Asha Patil')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows the admin link to admins', () => {
    renderNavbar(person('ADMIN'));
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
  });

  it('logs out when asked', async () => {
    const onLogout = renderNavbar(person('USER'));
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(onLogout).toHaveBeenCalled();
  });
});
