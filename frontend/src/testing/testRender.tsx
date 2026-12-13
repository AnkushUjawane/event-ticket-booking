import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { tokenStore } from '../api';
import App from '../App';
import { mockApi, type Route } from './testUtils';
import type { User } from '../types';

interface Options {
  user?: User | null;
  routes?: Record<string, Route>;
}

export const renderApp = (path = '/', { user = null, routes = {} }: Options = {}) => {
  if (user) tokenStore.set('test-token');
  const fetchMock = mockApi({ ...(user ? { 'GET /api/auth/me': { body: { user } } } : {}), ...routes });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return fetchMock;
};
