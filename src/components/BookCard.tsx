import React from 'react';
import { Book, ReadingProgress } from '../types';
import { Star, Flame, Play, FileText, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface BookCardProps {
  key?: string;
  book: Book;
  progress?: ReadingProgress | null;
  isPurchased?: boolean;
  onClick: () => void;
}

export default function BookCard({ book, progress, isPurchased, onClick }: BookCardProps) {
  // Rendering star rating
  const renderStars = (rating: number) => {
    const stars = [];
    const floor = Math.floor(rating);
    for (let i = 0; i < 5; i++) {
      if (i < floor) {
        stars.push(<Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />);
      } else {
        stars.push(<Star key={i} className="w-3 h-3 text-zinc-650 shrink-0" />);
      }
    }
    return stars;
  };

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.02 }}
      onClick={onClick}
      className="group flex flex-col cursor-pointer bg-zinc-950 border border-zinc-900 hover:border-amber-400/20 rounded-xl overflow-hidden p-3 transition-all select-none"
    >
      {/* Book Cover Frame Container */}
      <div className="relative aspect-[2/3] w-full bg-zinc-900 rounded-lg overflow-hidden shelf-shadow shadow-xl group-hover:shadow-amber-500/5 transition-all">
        <img
          src={book.coverUrl}
          alt={book.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />

        {/* Realistic spine fold shading overlay on the left */}
        <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/80 via-black/20 to-transparent pointer-events-none" />
        {/* Shine highlight */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none opacity-40 group-hover:opacity-60 transition-opacity" />

        {/* Badges/Category tagging */}
        {book.isFeatured && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold text-[9px] uppercase tracking-wider shadow-md">
            <Flame className="w-2.5 h-2.5" /> Destaque
          </span>
        )}

        {isPurchased && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950/80 border border-emerald-500/30 text-emerald-400 font-bold text-[9px] uppercase tracking-widest backdrop-blur">
            <CheckCircle2 className="w-2.5 h-2.5" /> Adquirido
          </span>
        )}

        {/* Read action overlay icon */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
          <div className="p-3 bg-amber-500 rounded-full text-zinc-950 shadow-lg scale-90 group-hover:scale-100 transition-transform duration-300">
            {isPurchased ? <Play className="w-5 h-5 fill-zinc-950" /> : <FileText className="w-5 h-5" />}
          </div>
        </div>
      </div>

      {/* Book Title & Author Section */}
      <div className="mt-3 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-title-md text-sm text-slate-100 leading-snug group-hover:text-amber-400 transition-colors line-clamp-1">
            {book.title}
          </h3>
          <p className="text-zinc-500 text-xs italic mt-0.5 truncate">{book.author}</p>
        </div>

        {/* Footer Metrics & Price tags */}
        <div className="mt-2.5 py-1.5 border-t border-zinc-900 flex items-center justify-between gap-1 text-[11px]">
          <div className="flex items-center gap-0.5">
            {renderStars(book.rating)}
          </div>
          
          <div className="font-bold text-amber-500 font-mono">
            {isPurchased ? 'Ler agora' : `R$ ${book.price.toFixed(2)}`}
          </div>
        </div>

        {/* Progress horizontal bars if active progress exists */}
        {progress && progress.progressPercent > 0 && (
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-[9px] text-zinc-500 font-mono">
              <span className="uppercase tracking-widest">{progress.status === 'lido' ? 'Concluído' : 'Ler lendo'}</span>
              <span>{Math.round(progress.progressPercent)}%</span>
            </div>
            <div className="w-full bg-zinc-900 h-1 rounded-full overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full shadow-[0_0_5px_rgba(245,202,80,0.5)] transition-all duration-1000"
                style={{ width: `${progress.progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
