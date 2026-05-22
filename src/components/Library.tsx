import React, { useState, useEffect } from 'react';
import { Book, ReadingProgress, Favorite } from '../types';
import { dbService } from '../firebase/dbService';
import BookCard from './BookCard';
import { Star, BookOpen, Clock, Download, CircleDot, Info, Bookmark, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LibraryProps {
  userId: string;
  purchases: any[];
  onBookSelected: (book: Book) => void;
}

type LibraryTab = 'reading' | 'planning' | 'concluded' | 'favorites';

export default function Library({ userId, purchases, onBookSelected }: LibraryProps) {
  const [books, setBooks] = useState<Book[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [progresses, setProgresses] = useState<ReadingProgress[]>([]);
  const [activeTab, setActiveTab] = useState<LibraryTab>('reading');
  const [downloads, setDownloads] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLibraryData();
    // Load local simulated downloads list
    const localDownloads = localStorage.getItem('premium_library_downloads');
    if (localDownloads) {
      setDownloads(JSON.parse(localDownloads));
    }
  }, [userId, purchases]);

  const loadLibraryData = async () => {
    setLoading(true);
    try {
      const allBooks = await dbService.getBooks();
      setBooks(allBooks);

      const favs = await dbService.getFavorites(userId);
      setFavorites(favs);

      const progs = await dbService.getAllProgresses(userId);
      setProgresses(progs);
    } catch (e) {
      console.error('Error fetching library data:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleDownload = (e: React.MouseEvent, bookId: string) => {
    e.stopPropagation();
    let updated;
    if (downloads.includes(bookId)) {
      updated = downloads.filter(id => id !== bookId);
    } else {
      updated = [...downloads, bookId];
    }
    setDownloads(updated);
    localStorage.setItem('premium_library_downloads', JSON.stringify(updated));
  };

  // Purchased items list
  const purchasedBookIds = purchases.map(p => p.bookId);
  const purchasedBooks = books.filter(b => purchasedBookIds.includes(b.id));

  // Category filters based on active reading progress status
  const getFilteredBooks = () => {
    switch (activeTab) {
      case 'reading':
        // Filter: Books where reading progress status == 'lendo' OR (is purchased but doesn't have progress yet - default)
        return purchasedBooks.filter(book => {
          const prog = progresses.find(p => p.bookId === book.id);
          return !prog || prog.status === 'lendo';
        });
      case 'planning':
        // Filter: Bookmarks / Reading progress == 'quero_ler'
        return purchasedBooks.filter(book => {
          const prog = progresses.find(p => p.bookId === book.id);
          return prog && prog.status === 'quero_ler';
        });
      case 'concluded':
        // Filter: Reading progress == 'lido'
        return purchasedBooks.filter(book => {
          const prog = progresses.find(p => p.bookId === book.id);
          return prog && prog.status === 'lido';
        });
      case 'favorites':
        // Filter: In favorites collection
        const favIds = favorites.map(f => f.bookId);
        return books.filter(book => favIds.includes(book.id));
      default:
        return [];
    }
  };

  const filtered = getFilteredBooks();

  return (
    <div className="pb-16 min-h-[90vh]">
      {/* Page Title & Stats */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <span className="flex items-center gap-1.5 text-xs text-amber-500 font-bold uppercase tracking-widest pl-0.5">
            <Bookmark className="w-4 h-4 text-amber-500" /> Seus Tesouros Adquiridos
          </span>
          <h2 className="font-title-md text-3xl font-medium italic tracking-tight text-slate-100">Estante Particular</h2>
          <p className="text-zinc-500 text-sm mt-1">Seus manuscritos disponíveis para leitura imediata fora do mundo.</p>
        </div>

        {/* Stats metrics */}
        <div className="flex gap-4 p-3.5 bg-zinc-950 border border-zinc-900 rounded-xl max-w-sm">
          <div className="text-center px-4">
            <div className="font-mono text-slate-200 text-lg font-bold">{purchasedBooks.length}</div>
            <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-wider mt-0.5">Ebooks</div>
          </div>
          <div className="h-8 w-[1.5px] bg-zinc-900 align-middle self-center" />
          <div className="text-center px-4">
            <div className="font-mono text-slate-200 text-lg font-bold">{progresses.filter(p => p.status === 'lendo').length}</div>
            <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-wider mt-0.5">Lendo</div>
          </div>
          <div className="h-8 w-[1.5px] bg-zinc-900 align-middle self-center" />
          <div className="text-center px-4">
            <div className="font-mono text-slate-200 text-lg font-bold">{progresses.filter(p => p.status === 'lido').length}</div>
            <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-wider mt-0.5">Lidos</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex items-center justify-center">
          <div className="relative w-12 h-12 border-2 border-amber-500/10 border-t-amber-400 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Bookcase Sub-headings Tabs */}
          <div className="flex border-b border-zinc-900 overflow-x-auto scrollbar-none gap-6">
            {(['reading', 'planning', 'concluded', 'favorites'] as LibraryTab[]).map((tab) => {
              const label = {
                reading: 'Lendo Atualmente',
                planning: 'Quero Ler',
                concluded: 'Concluídos (Lido)',
                favorites: 'Meus Favoritos'
              }[tab];

              const icon = {
                reading: <BookOpen className="w-4 h-4" />,
                planning: <CircleDot className="w-4 h-4 text-emerald-400" />,
                concluded: <Clock className="w-4 h-4 text-amber-500" />,
                favorites: <Star className="w-4 h-4 text-rose-450 fill-rose-500/10" />
              }[tab];

              const isSelected = activeTab === tab;

              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 py-3.5 border-b-2 font-semibold text-xs uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-amber-500 text-amber-400 shadow-[0_5px_15px_-5px_rgba(245,202,80,0.25)]'
                      : 'border-transparent text-zinc-500 hover:text-slate-350'
                  }`}
                >
                  {icon}
                  {label}
                </button>
              );
            })}
          </div>

          {/* Bookcase Rows content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {filtered.length === 0 ? (
                <div className="py-24 text-center border border-dashed border-zinc-900 rounded-2xl flex flex-col items-center justify-center text-zinc-500 max-w-xl mx-auto space-y-4">
                  <div className="w-12 h-12 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-700 bg-zinc-950">
                    <Bookmark className="w-5 h-5 shrink-0" />
                  </div>
                  <div>
                    <h4 className="text-slate-200 font-semibold mb-1">Prateleira Vazia</h4>
                    <p className="text-zinc-500 text-xs px-8 max-w-sm mx-auto leading-relaxed">
                      {activeTab === 'favorites'
                        ? 'Você ainda não marcou livros como favoritos em nossa loja.'
                        : 'Você não possui livros com esse marcador organizacional neste momento.'}
                    </p>
                  </div>
                </div>
              ) : (
                /* Book grid list with offline indicators */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {filtered.map((book) => {
                    const progress = progresses.find(p => p.bookId === book.id);
                    const isDownloaded = downloads.includes(book.id);

                    return (
                      <div key={book.id} className="relative group/libraryCard">
                        {/* Offline download toggle indicator at top */}
                        <button
                          onClick={(e) => toggleDownload(e, book.id)}
                          title={isDownloaded ? 'Excluir do dispositivo (Simulado)' : 'Baixar para ler Offline (Simulado)'}
                          className={`absolute top-4 right-4 z-20 p-1.5 rounded-full border shadow-md transition-all cursor-pointer opacity-0 group-hover/libraryCard:opacity-100 focus:opacity-100 ${
                            isDownloaded
                              ? 'bg-emerald-950 border-emerald-500 text-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-amber-400'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <BookCard
                          book={book}
                          progress={progress}
                          isPurchased={purchasedBookIds.includes(book.id)}
                          onClick={() => onBookSelected(book)}
                        />

                        {/* Miniature download bar beneath */}
                        {isDownloaded && (
                          <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold tracking-widest backdrop-blur">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> OFFLINE
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Quick Offline Tips Box */}
          <div className="p-4 bg-zinc-950/40 border border-zinc-900 rounded-xl max-w-2xl flex gap-3 text-xs leading-relaxed text-zinc-500">
            <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-350">Uso no Dispositivo Móvel:</span> Clique no pequeno ícone de download que surge sobre a capa para "baixar" os ebooks localmente. Nossos tomos armazenados no cache da Biblioteca Premium podem ser lidos perfeitamente no avião, no metrô ou em praias desertas.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
