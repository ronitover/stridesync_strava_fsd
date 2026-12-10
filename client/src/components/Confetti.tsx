import type { CSSProperties } from 'react';

const COLORS = ['#FC4C02', '#F2B705', '#FFFFFF', '#E34402', '#FFD38A'];
const PIECES = 40;

// Deterministic burst from the top-centre; purely decorative and never blocks clicks.
export default function Confetti() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2;
        const dist = 160 + ((i * 37) % 140);
        const style = {
          left: '50%',
          top: '28%',
          backgroundColor: COLORS[i % COLORS.length],
          '--dx': `${Math.cos(angle) * dist}px`,
          '--dy': `${Math.sin(angle) * dist + 220}px`,
          '--rot': `${(i * 47) % 720 - 360}deg`,
          animation: `confetti 1500ms cubic-bezier(.2,.7,.4,1) ${(i % 5) * 20}ms both`,
          boxShadow: '0 0 0 1px rgb(0 0 0 / 0.06)',
        } as CSSProperties;
        return <span key={i} className={i % 3 === 0 ? 'absolute h-2 w-2 rounded-full' : 'absolute h-3 w-1.5 rounded-sm'} style={style} />;
      })}
    </div>
  );
}
