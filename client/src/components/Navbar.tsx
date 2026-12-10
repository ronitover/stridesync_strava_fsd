import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import Avatar from './Avatar';
import { buttonClass } from './ui/Button';
import { cn } from '../utils/cn';

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/feed', label: 'Feed' },
  { to: '/goals', label: 'Goals' },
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
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-[60px] max-w-[1100px] items-center gap-4 px-4">
        <Link to="/" aria-label="StrideSync home" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <Logo />
        </Link>

        <nav aria-label="Main" className="ml-2 flex h-full flex-1 items-center gap-1 sm:ml-6 sm:gap-2">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                cn(
                  'relative flex h-full items-center px-2 text-sm font-semibold transition-colors sm:px-3',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
                  isActive ? 'text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand' : 'text-muted hover:text-ink'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <Link to="/log" className={cn(buttonClass('primary', 'sm'), 'hidden sm:inline-flex')}>
          + Log activity
        </Link>
        <Link to="/log" aria-label="Log activity" className={cn(buttonClass('primary', 'sm'), 'w-8 px-0 sm:hidden')}>
          +
        </Link>

        {user && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 cursor-pointer"
            >
              <Avatar name={user.name} color={user.avatarColor} size="sm" />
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
    </header>
  );
}
