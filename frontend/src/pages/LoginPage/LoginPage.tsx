import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getErrorMessage } from '../../api';
import { useAuth } from '../../auth';
import type { AuthValues } from '../../components/AuthForm';
import { AuthPage } from '../AuthPage';

export function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [status, setStatus] = useState({ busy: false, error: '' });
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (user) return <Navigate to={from} replace />;

  const submit = async ({ email, password }: AuthValues) => {
    setStatus({ busy: true, error: '' });
    try {
      await login(email, password);
    } catch (e) {
      setStatus({ busy: false, error: getErrorMessage(e) });
    }
  };

  return <AuthPage mode="login" onSubmit={submit} busy={status.busy} error={status.error} />;
}
