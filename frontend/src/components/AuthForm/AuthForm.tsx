import { FormEvent, useState } from 'react';

export interface AuthValues {
  name: string;
  email: string;
  password: string;
}

interface Props {
  mode: 'login' | 'register';
  onSubmit: (values: AuthValues) => void | Promise<void>;
  busy?: boolean;
  error?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validate = (mode: Props['mode'], values: AuthValues) => {
  const errors: Partial<Record<keyof AuthValues, string>> = {};
  if (mode === 'register' && !values.name) errors.name = 'Name is required';
  if (!EMAIL_PATTERN.test(values.email)) errors.email = 'Enter a valid email address';
  if (mode === 'register' && values.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (mode === 'login' && !values.password) errors.password = 'Password is required';
  return errors;
};

export function AuthForm({ mode, onSubmit, busy = false, error }: Props) {
  const [values, setValues] = useState<AuthValues>({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof AuthValues, string>>>({});

  const update = (field: keyof AuthValues) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [field]: e.target.value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = { name: values.name.trim(), email: values.email.trim(), password: values.password };
    const found = validate(mode, cleaned);
    setErrors(found);
    if (Object.keys(found).length === 0) void onSubmit(cleaned);
  };

  const field = (key: keyof AuthValues, label: string, type: string, autoComplete: string) => (
    <div>
      <label htmlFor={key} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={key}
        type={type}
        autoComplete={autoComplete}
        value={values[key]}
        onChange={update(key)}
        aria-invalid={Boolean(errors[key])}
        className="input"
      />
      {errors[key] && <p className="mt-1 text-xs text-rose-600">{errors[key]}</p>}
    </div>
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-5">
      {mode === 'register' && field('name', 'Name', 'text', 'name')}
      {field('email', 'Email', 'email', 'email')}
      {field('password', 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password')}

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
        {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
      </button>
    </form>
  );
}
