import { LogoMark } from './Logo';

interface PhotoWithStatsProps {
  src: string;
  alt: string;
  stats: string;
}

// Full-bleed photo with a StrideSync stats watermark in the bottom-left corner.
export default function PhotoWithStats({ src, alt, stats }: PhotoWithStatsProps) {
  return (
    <figure className="relative aspect-[4/3] overflow-hidden rounded-lg bg-line">
      <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent px-3 pt-10 pb-3 text-sm font-semibold text-white tabular-nums">
        <LogoMark className="h-5 w-5 shrink-0" />
        <span>{stats}</span>
      </figcaption>
    </figure>
  );
}
