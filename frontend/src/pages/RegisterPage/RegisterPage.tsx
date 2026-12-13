import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getErrorMessage } from '../../api';
import { useAuth } from '../../auth';
import type { AuthValues } from '../../components/AuthForm';
import { AuthPage } from '../AuthPage';

export function RegisterPage() {
  const { user, register } = useAuth();
  const [status, setStatus] = useState({ busy: false, error: '' });

  if (user) return <Navigate to="/" replace />;

  const submit = async ({ name, email, password }: AuthValues) => {
    setStatus({ busy: true, error: '' });
    try {
      await register(name, email, password);
    } catch (e) {
      setStatus({ busy: false, error: getErrorMessage(e) });
    }
  };

  return <AuthPage mode="register" onSubmit={submit} busy={status.busy} error={status.error} />;
}
