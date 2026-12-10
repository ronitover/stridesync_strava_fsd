import type { GoalType } from '../types';

const paths: Record<GoalType, JSX.Element> = {
  run: (
    <>
      <circle cx="14" cy="4.5" r="2" />
      <path d="M8 21l3-6 3 2 1 5M10.5 9.5L14 8l3 3 3 1M14 8l-2.5 7M7 12l3.5-2.5" />
    </>
  ),
  ride: (
    <>
      <circle cx="5.5" cy="16.5" r="3.5" />
      <circle cx="18.5" cy="16.5" r="3.5" />
      <path d="M5.5 16.5L9 9h6l3.5 7.5M9 9l3 7.5h-6.5M14 6h2.5l-1.5 3" />
    </>
  ),
  walk: (
    <>
      <circle cx="12.5" cy="4.5" r="2" />
      <path d="M9 21l2-6 2.5 2v4M11 15l1-6 3 3h3M12 9l-3 2v3" />
    </>
  ),
  swim: (
    <>
      <circle cx="16" cy="7" r="2" />
      <path d="M3 17c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1M3 21c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1M6 13l4-4 3 3 2-2" />
    </>
  ),
  hike: <path d="M3 20l6-10 4 6 2-3 6 7H3zM9 10l1.5 2.5" />,
  any: <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
};

interface SportIconProps {
  type: GoalType;
  className?: string;
}

export default function SportIcon({ type, className = 'h-5 w-5' }: SportIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  );
}
