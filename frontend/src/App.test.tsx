import { screen } from '@testing-library/react';
import { renderApp } from './testing/testRender';

describe('App', () => {
  it('renders the brand name', () => {
    renderApp('/');
    expect(screen.getByRole('link', { name: /eventify/i })).toBeInTheDocument();
  });

  it('welcomes guests with the hero and calls to action', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/unforgettable/i);
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'I already have an account' })).toHaveAttribute('href', '/login');
  });

  it('shows the sign in page at /login', () => {
    renderApp('/login');
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create one' })).toHaveAttribute('href', '/register');
  });

  it('shows the registration page at /register', () => {
    renderApp('/register');
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('shows a not found page for unknown routes', () => {
    renderApp('/nowhere');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
