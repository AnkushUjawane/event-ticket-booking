import { Link } from 'react-router-dom';
import { AuthForm, type AuthValues } from '../../components/AuthForm';

interface Props {
  mode: 'login' | 'register';
  onSubmit: (values: AuthValues) => void | Promise<void>;
  busy?: boolean;
  error?: string;
}

export function AuthPage({ mode, onSubmit, busy, error }: Props) {
  const isLogin = mode === 'login';
  return (
    <main className="mx-auto grid min-h-[calc(100vh-65px)] max-w-5xl items-center gap-8 px-4 py-10 lg:grid-cols-2">
      <section className="hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 p-10 text-white shadow-xl lg:block">
        <p className="text-5xl" aria-hidden="true">
          🎶
        </p>
        <h2 className="mt-6 text-3xl font-extrabold leading-tight">Your seat is waiting.</h2>
        <p className="mt-3 text-indigo-100">
          Book tickets, manage your bookings and never miss the live moments you love.
        </p>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">
          {isLogin ? 'Sign in to book tickets and see your bookings.' : 'It takes less than a minute.'}
        </p>
        <AuthForm mode={mode} onSubmit={onSubmit} busy={busy} error={error} />
        <p className="mt-6 text-center text-sm text-slate-600">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-indigo-600 hover:underline">
            {isLogin ? 'Create one' : 'Sign in'}
          </Link>
        </p>
      </section>
    </main>
  );
}
