import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { buttonClass } from '../components/ui/Button';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found · StrideSync';
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo />
      <p className="mt-10 text-6xl font-extrabold tabular-nums text-brand">404</p>
      <h1 className="mt-3 text-xl font-bold text-ink">This route doesn't exist</h1>
      <p className="mt-1 text-sm text-muted">Looks like you took a wrong turn on the trail.</p>
      <Link to="/" className={`${buttonClass('primary')} mt-6`}>
        Back to dashboard
      </Link>
    </main>
  );
}
