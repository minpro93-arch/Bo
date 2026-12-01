import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { BookItem } from '../types.ts';

interface BookCoverCardProps {
  book: BookItem;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const TONE_STYLES: Record<
  NonNullable<BookItem['coverTone']>,
  { bg: string; border: string; titleColor: string; subColor: string; band: string }
> = {
  sage: {
    bg: 'bg-[#E5ECE6]',
    border: 'border-[#C9D6CB]',
    titleColor: 'text-[#28382D]',
    subColor: 'text-[#4E6455]',
    band: 'bg-[#4A6352]',
  },
  walnut: {
    bg: 'bg-[#EBE3D9]',
    border: 'border-[#D4C5B4]',
    titleColor: 'text-[#32251D]',
    subColor: 'text-[#665244]',
    band: 'bg-[#5A4436]',
  },
  cream: {
    bg: 'bg-[#F5EFE3]',
    border: 'border-[#DFD4BE]',
    titleColor: 'text-[#3A2E26]',
    subColor: 'text-[#6E5D52]',
    band: 'bg-[#8C745D]',
  },
  ochre: {
    bg: 'bg-[#EFE6D4]',
    border: 'border-[#DAC8A8]',
    titleColor: 'text-[#3B2E1E]',
    subColor: 'text-[#735D3E]',
    band: 'bg-[#947447]',
  },
  slate: {
    bg: 'bg-[#E4E8EA]',
    border: 'border-[#C6CFD4]',
    titleColor: 'text-[#242D33]',
    subColor: 'text-[#526069]',
    band: 'bg-[#455661]',
  },
  moss: {
    bg: 'bg-[#E7EBE2]',
    border: 'border-[#CCD4C2]',
    titleColor: 'text-[#2C3524]',
    subColor: 'text-[#566349]',
    band: 'bg-[#59684B]',
  },
};

export function BookCoverCard({ book, className = '', size = 'md' }: BookCoverCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const tone = TONE_STYLES[book.coverTone || 'cream'];

  const showImage = Boolean(book.coverUrl) && !imgFailed;

  const titleSizeClass =
    size === 'sm'
      ? 'text-xs leading-snug'
      : size === 'lg'
        ? 'text-lg leading-snug'
        : 'text-sm leading-snug';

  if (showImage) {
    return (
      <div
        className={`relative aspect-[3/4] overflow-hidden rounded-lg border border-[#3A2E26]/12 bg-[#F4EFE6] ${className}`}
      >
        <img
          src={book.coverUrl}
          alt={`${book.title} 도서 표지`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-lg border ${tone.border} ${tone.bg} flex flex-col justify-between p-3.5 select-none shadow-[inset_6px_0_10px_-6px_rgba(58,46,38,0.18)] ${className}`}
      aria-label={`${book.title} 표지`}
    >
      {/* Left spine crease */}
      <div className="pointer-events-none absolute inset-y-0 left-2 w-px bg-[#3A2E26]/10" />

      <div className="pl-1.5 flex items-center justify-between gap-2">
        <span className={`text-[10px] font-medium tracking-wide truncate ${tone.subColor}`}>
          {book.genres[0] || '도서'}
        </span>
        <BookOpen className={`h-3.5 w-3.5 shrink-0 opacity-60 ${tone.subColor}`} aria-hidden="true" />
      </div>

      <div className="pl-1.5 my-auto py-2">
        <div className={`h-0.5 w-6 mb-2 ${tone.band} opacity-75`} />
        <p className={`font-serif-display font-semibold line-clamp-3 ${titleSizeClass} ${tone.titleColor}`}>
          {book.title}
        </p>
      </div>

      <div className="pl-1.5 pt-2 border-t border-[#3A2E26]/10">
        <p className={`text-[11px] font-medium truncate ${tone.subColor}`}>{book.author}</p>
        <p className={`text-[10px] truncate opacity-80 ${tone.subColor}`}>{book.publisher}</p>
      </div>
    </div>
  );
}
