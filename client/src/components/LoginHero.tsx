import { useCallback, useState, type ReactNode } from 'react';
import LoginHeroCanvas from './LoginHeroCanvas';
import { cn } from '../utils/cn';

// Free-licence photo in client/public/images. If it fails to load the panel falls back to the
// brand gradient underneath the tint and shader.
const HERO_PHOTO: string | null = '/images/login-hero.jpg';

interface LoginHeroProps {
  className?: string;
  routeBaseline?: number;
  children: ReactNode;
}

// Layers: brand gradient, optional photo, orange multiply tint, WebGL terrain + route, dark scrim, content.
export default function LoginHero({ className, routeBaseline, children }: LoginHeroProps) {
  const [photoOk, setPhotoOk] = useState(HERO_PHOTO !== null);
  const [webgl, setWebgl] = useState(true);
  const handleUnavailable = useCallback(() => setWebgl(false), []);

  return (
    <div className={cn('relative isolate overflow-hidden bg-gradient-to-br from-brand to-brand-dark text-white', className)}>
      {photoOk && HERO_PHOTO && (
        <img src={HERO_PHOTO} alt="" aria-hidden="true" onError={() => setPhotoOk(false)} className="absolute inset-0 -z-10 h-full w-full object-cover object-[center_30%]" />
      )}
      {photoOk && <div className="absolute inset-0 -z-10 bg-brand/60 mix-blend-multiply" />}
      {webgl && <LoginHeroCanvas routeBaseline={routeBaseline} onUnavailable={handleUnavailable} className="absolute inset-0 -z-10 h-full w-full" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/50 via-black/15 to-black/10" />
      {children}
    </div>
  );
}
