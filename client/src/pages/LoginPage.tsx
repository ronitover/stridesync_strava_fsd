import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorField, getErrorMessage } from '../api/api';
import Logo from '../components/Logo';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { cn } from '../utils/cn';

type Mode = 'login' | 'register';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = (mode === 'login' ? 'Log in' : 'Sign up') + ' · StrideSync';
  }, [mode]);

  // Return to the page that redirected here (e.g. /feed), or the dashboard.
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (user) return <Navigate to={from} replace />;

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (mode === 'register' && (name.trim().length < 2 || name.trim().length > 40)) next.name = 'Name must be 2 to 40 characters';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address';
    if (mode === 'register' ? password.length < 6 : password.length === 0) {
      next.password = mode === 'register' ? 'Password must be at least 6 characters' : 'Password is required';
    }
    return next;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setApiError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
      navigate(from, { replace: true });
    } catch (err) {
      const field = getErrorField(err);
      const message = getErrorMessage(err);
      if (field === 'name' || field === 'email' || field === 'password') setErrors({ [field]: message });
      else setApiError(message);
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setApiError('');
  }

  function useDemo() {
    setMode('login');
    setEmail('priya@demo.com');
    setPassword('password123');
    setErrors({});
    setApiError('');
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand to-brand-dark p-12 text-white lg:flex">
        <Logo light />
        <div className="max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">Every kilometre counts toward your goal.</h1>
          <ul className="mt-8 space-y-4 text-white/90">
            {[
              ['Live goal tracking', 'See your weekly progress on every screen, and preview it before you save.'],
              ['A feed worth reading', 'Filter out short commutes and surface the efforts that matter.'],
              ['Automatic personal bests', 'Longest, fastest and first efforts are badged for you.'],
            ].map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">✓</span>
                <span>
                  <span className="block font-semibold text-white">{title}</span>
                  <span className="text-sm">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/70">Built for athletes who set goals and keep them.</p>
        <svg className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 text-white/10" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="24" />
        </svg>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
            <p className="mt-3 text-sm text-muted">Every kilometre counts toward your goal.</p>
          </div>

          <div className="rounded-card border border-line bg-white p-6 shadow-card sm:p-8">
            <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 rounded-lg bg-surface p-1">
              {(['login', 'register'] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={cn(
                    'rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    mode === m ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
                  )}
                >
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </button>
              ))}
            </div>

            <h2 className="text-xl font-bold text-ink">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p className="mt-1 text-sm text-muted">
              {mode === 'login' ? 'Log in to see your weekly progress.' : 'Start tracking your weekly goals in seconds.'}
            </p>

            {apiError && (
              <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {mode === 'register' && (
                <Input id="name" label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="Priya Sharma" />
              )}
              <Input id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} placeholder="you@example.com" />
              <Input
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                hint={mode === 'register' ? 'At least 6 characters' : undefined}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="rounded px-1.5 py-0.5 text-xs font-semibold text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                }
              />
              <Button type="submit" loading={submitting} className="w-full">
                {mode === 'login' ? 'Log in' : 'Create account'}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
            </div>
            <Button type="button" variant="secondary" className="w-full" onClick={useDemo}>
              Use demo account
            </Button>
            <p className="mt-3 text-center text-xs text-muted">Fills in Priya's demo login. Then press Log in.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
