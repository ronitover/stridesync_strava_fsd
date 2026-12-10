import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import Avatar from './Avatar';
import GoalMiniBar, { GoalProgressLine } from './GoalMiniBar';
import { cn } from '../utils/cn';

const icons = {
  dashboard: <path d="M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z" />,
  feed: <path d="M4 6h16M4 12h16M4 18h10" />,
  goals: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </>
  ),
};

const links = [
  { to: '/', label: 'Dashboard', icon: icons.dashboard },
  { to: '/feed', label: 'Feed', icon: icons.feed },
  { to: '/goals', label: 'Goals', icon: icons.goals },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-[1100px] items-stretch gap-2 px-4 sm:gap-4">
          <Link to="/" aria-label="StrideSync home" className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo compact />
          </Link>

          <nav aria-label="Main" className="flex flex-1 items-stretch sm:ml-4">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                aria-label={l.label}
                className={({ isActive }) =>
                  cn(
                    '-mb-px flex items-center gap-1.5 border-b-2 px-2 text-sm font-semibold transition-colors sm:px-3',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
                    isActive ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
                  )
                }
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {l.icon}
                </svg>
                <span className="hidden sm:inline">{l.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <GoalMiniBar />
            <Link
              to="/log"
              aria-label="Log activity"
              className="inline-flex h-8 items-center justify-center rounded-lg bg-brand px-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:px-3"
            >
              +<span className="ml-1 hidden sm:inline">Log activity</span>
            </Link>

            {user && (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-1 rounded-full text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 cursor-pointer"
                >
                  <Avatar name={user.name} color={user.avatarColor} size="sm" />
                  <svg viewBox="0 0 12 12" className={cn('hidden h-3 w-3 transition-transform sm:block', menuOpen && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M3 4.5l3 3 3-3" />
                  </svg>
                </button>
                {menuOpen && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-card border border-line bg-white py-1 shadow-lg">
                    <div className="border-b border-line px-4 py-3">
                      <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <button role="menuitem" type="button" onClick={handleLogout} className="w-full px-4 py-2.5 text-left text-sm text-ink-2 hover:bg-surface hover:text-ink cursor-pointer">
                      Log out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <GoalProgressLine />
    </header>
  );
}
