import React, { useState, useEffect, useRef } from 'react';
import { Book, ReadingProgress, Bookmark } from '../types';
import { dbService } from '../firebase/dbService';
import {
  ChevronLeft,
  ChevronRight,
  Settings,
  Bookmark as BookmarkIcon,
  X,
  Type,
  Maximize2,
  Menu,
  RotateCcw,
  BookOpen,
  Check,
  CheckSquare,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EbookReaderProps {
  userId: string;
  book: Book;
  onBack: () => void;
}

type ReaderTheme = 'paper' | 'sepia' | 'midnight';
type FontStyle = 'serif' | 'sans' | 'mono';

export default function EbookReader({ userId, book, onBack }: EbookReaderProps) {
  // Navigation / Reading Index
  const [chapterIndex, setChapterIndex] = useState(0);
  const [pageIndex, setPageIndex] = useState(0); // Index of paragraph chunks in active chapter
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [readingStatus, setReadingStatus] = useState<'quero_ler' | 'lendo' | 'lido'>('lendo');

  // Interactive controls
  const [showSettings, setShowSettings] = useState(false);
  const [showChapters, setShowChapters] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState('');

  // Reader Style Customizations
  const [theme, setTheme] = useState<ReaderTheme>('sepia');
  const [fontSize, setFontSize] = useState<number>(16);
  const [fontStyle, setFontStyle] = useState<FontStyle>('serif');
  const [lineHeight, setLineHeight] = useState<string>('relaxed'); // relaxed, double, snug

  // Page animation direction
  const [direction, setDirection] = useState(0); // -1 for left sweep, 1 for right sweep

  const activeChapter = book.chapters[chapterIndex] || book.chapters[0];
  // Slice paragraphs as pages for realistic book paging
  const pages = activeChapter.content.split('\n\n').filter(p => p.trim() !== '');

  useEffect(() => {
    loadReadingProgress();
  }, [book.id, userId]);

  const loadReadingProgress = async () => {
    try {
      const savedProg = await dbService.getProgress(userId, book.id);
      if (savedProg) {
        setProgress(savedProg);
        setChapterIndex(savedProg.chapterIndex);
        setReadingStatus(savedProg.status);
        
        // Map progress percentage back to page indices
        const estPage = Math.floor((savedProg.progressPercent / 100) * pages.length);
        setPageIndex(Math.max(0, Math.min(estPage, pages.length - 1)));
      } else {
        // Create initial progress marker
        const initProg: ReadingProgress = {
          id: `${userId}_${book.id}`,
          userId,
          bookId: book.id,
          chapterIndex: 0,
          progressPercent: 0,
          status: 'lendo',
          lastReadAt: new Date().toISOString()
        };
        await dbService.saveProgress(initProg);
        setProgress(initProg);
      }

      // Load bookmarks
      const bmarks = await dbService.getBookmarks(userId, book.id);
      setBookmarks(bmarks);
    } catch (e) {
      console.error('Error listing progress:', e);
    }
  };

  // Sync Reading Progress on Page Turn
  const syncProgress = async (newChapIdx: number, newPageIdx: number, overridenStatus?: 'quero_ler' | 'lendo' | 'lido') => {
    if (!progress) return;

    const percent = pages.length > 0 ? (newPageIdx / pages.length) * 100 : 0;
    const finalStatus = overridenStatus || readingStatus;

    const updated: ReadingProgress = {
      ...progress,
      chapterIndex: newChapIdx,
      progressPercent: Number(percent.toFixed(1)),
      status: finalStatus,
      lastReadAt: new Date().toISOString()
    };

    try {
      await dbService.saveProgress(updated);
      setProgress(updated);
    } catch (e) {
      console.error('Error syncing progress:', e);
    }
  };

  const handlePageNext = () => {
    if (pageIndex < pages.length - 1) {
      setDirection(1);
      const nextInst = pageIndex + 1;
      setPageIndex(nextInst);
      syncProgress(chapterIndex, nextInst);
    } else if (chapterIndex < book.chapters.length - 1) {
      // Transition to next chapter
      setDirection(1);
      const nextChap = chapterIndex + 1;
      setChapterIndex(nextChap);
      setPageIndex(0);
      syncProgress(nextChap, 0);
    } else {
      // Completed book!
      alert('Você concluiu as páginas deste livro! Parabéns por essa enriquecedora leitura.');
      setReadingStatus('lido');
      syncProgress(chapterIndex, pageIndex, 'lido');
    }
  };

  const handlePagePrev = () => {
    if (pageIndex > 0) {
      setDirection(-1);
      const prevInst = pageIndex - 1;
      setPageIndex(prevInst);
      syncProgress(chapterIndex, prevInst);
    } else if (chapterIndex > 0) {
      // Transition to previous chapter end
      setDirection(-1);
      const prevChap = chapterIndex - 1;
      setChapterIndex(prevChap);
      
      const prevPages = book.chapters[prevChap].content.split('\n\n').filter(p => p.trim() !== '');
      const lastPageIdx = Math.max(0, prevPages.length - 1);
      setPageIndex(lastPageIdx);
      
      syncProgress(prevChap, lastPageIdx);
    }
  };

  const handleChapterSelect = (idx: number) => {
    setDirection(1);
    setChapterIndex(idx);
    setPageIndex(0);
    syncProgress(idx, 0);
    setShowChapters(false);
  };

  const toggleBookmarked = async () => {
    const isBookmarked = bookmarks.some(b => b.chapterIndex === chapterIndex && b.progressPercent === pageIndex);
    
    if (isBookmarked) {
      const target = bookmarks.find(b => b.chapterIndex === chapterIndex && b.progressPercent === pageIndex);
      if (target) {
        await dbService.deleteBookmark(target.id);
        const filtered = bookmarks.filter(b => b.id !== target.id);
        setBookmarks(filtered);
      }
    } else {
      const newBmark: Bookmark = {
        id: 'bmark-' + Math.floor(Math.random() * 1000000),
        userId,
        bookId: book.id,
        chapterIndex,
        progressPercent: pageIndex,
        note: bookmarkNote.trim() || undefined,
        createdAt: new Date().toISOString()
      };
      await dbService.saveBookmark(newBmark);
      setBookmarks([...bookmarks, newBmark]);
      setBookmarkNote('');
      setShowBookmarks(false);
    }
  };

  const handleStatusChange = async (status: 'quero_ler' | 'lendo' | 'lido') => {
    setReadingStatus(status);
    syncProgress(chapterIndex, pageIndex, status);
  };

  // Typography combinations mapping
  const fontStyles = {
    serif: 'font-serif tracking-normal leading-relaxed',
    sans: 'font-sans tracking-wide leading-relaxed',
    mono: 'font-mono text-xs tracking-tight leading-snug',
  };

  const themeColors = {
    paper: 'bg-[#F9F7F1] text-zinc-800 border-yellow-100',
    sepia: 'bg-[#F3E6D0] text-[#4F3C2B] border-amber-900/10',
    midnight: 'bg-zinc-950 text-slate-300 border-zinc-900',
  };

  // Immersive transition swipe effects
  const swipeVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 300 : -300,
      opacity: 0,
      rotateY: dir > 0 ? 45 : -45
    }),
    center: {
      x: 0,
      opacity: 1,
      rotateY: 0,
      transition: {
        x: { type: 'spring', stiffness: 350, damping: 30 },
        opacity: { duration: 0.2 },
        rotateY: { duration: 0.4 }
      }
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 300 : -300,
      opacity: 0,
      rotateY: dir < 0 ? 45 : -45,
      transition: {
        x: { type: 'spring', stiffness: 350, damping: 30 },
        opacity: { duration: 0.2 },
        rotateY: { duration: 0.4 }
      }
    })
  };

  return (
    <div className={`fixed inset-0 z-40 flex flex-col h-[100dvh] overflow-hidden select-none transition-colors duration-300 ${
      theme === 'midnight' ? 'bg-zinc-950' : 'bg-[#e7dec7]'
    }`}>
      {/* Top Header Controls bar */}
      <header className={`h-14 px-4 flex items-center justify-between border-b ${
        theme === 'midnight' ? 'bg-zinc-900/50 border-zinc-850 text-slate-200' : 'bg-black/5 border-amber-900/10 text-zinc-950'
      } backdrop-blur-md relative z-30`}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 hover:bg-black/10 rounded-full transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 pr-2">
            <h1 className="font-semibold text-xs truncate uppercase tracking-widest max-w-[140px] md:max-w-[280px]">
              {book.title}
            </h1>
            <p className="text-[10px] opacity-60 italic truncate mt-0.5">{activeChapter.title}</p>
          </div>
        </div>

        {/* Operational buttons */}
        <div className="flex items-center gap-2">
          {/* Status selector directly on reader bar */}
          <div className="hidden sm:flex items-center bg-black/5 p-1 rounded-lg border border-amber-900/10 gap-1 mr-2 text-[10px] font-bold uppercase tracking-wider">
            <button
              onClick={() => handleStatusChange('quero_ler')}
              className={`px-2.5 py-1 rounded ${readingStatus === 'quero_ler' ? 'bg-amber-500 text-zinc-950 shadow-md' : 'opacity-60 text-current'}`}
            >
              Quero ler
            </button>
            <button
              onClick={() => handleStatusChange('lendo')}
              className={`px-2.5 py-1 rounded ${readingStatus === 'lendo' ? 'bg-amber-500 text-zinc-950 shadow-md' : 'opacity-60 text-current'}`}
            >
              Lendo
            </button>
            <button
              onClick={() => handleStatusChange('lido')}
              className={`px-2.5 py-1 rounded ${readingStatus === 'lido' ? 'bg-amber-400 text-zinc-950 shadow-md' : 'opacity-60 text-current'}`}
            >
              Lido
            </button>
          </div>

          <button
            onClick={() => { setShowChapters(true); setShowSettings(false); setShowBookmarks(false); }}
            className="p-1.5 hover:bg-black/15 rounded transition-all cursor-pointer"
            title="Capítulos"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            onClick={() => { setShowSettings(!showSettings); setShowChapters(false); setShowBookmarks(false); }}
            className="p-1.5 hover:bg-black/15 rounded transition-all cursor-pointer"
            title="Formatação"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={() => { setShowBookmarks(true); setShowSettings(false); setShowChapters(false); }}
            className={`p-1.5 hover:bg-black/15 rounded transition-all cursor-pointer ${
              bookmarks.some(b => b.chapterIndex === chapterIndex && b.progressPercent === pageIndex)
                ? 'text-amber-500'
                : 'text-zinc-400'
            }`}
            title="Notas e Marcadores"
          >
            <BookmarkIcon className="w-4 h-4 fill-current text-current" />
          </button>
        </div>
      </header>

      {/* Main Open Book tactile viewport */}
      <main className="flex-1 overflow-hidden flex items-center justify-center p-4 relative">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          {/* Authentic hardback paper canvas wrapper */}
          <motion.div
            key={`${chapterIndex}_${pageIndex}_${theme}`}
            custom={direction}
            variants={swipeVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className={`relative w-full max-w-2xl h-full max-h-[640px] md:max-h-[680px] rounded-2xl border flex flex-col justify-between overflow-hidden shadow-2xl p-6 md:p-10 select-text ${
              themeColors[theme]
            }`}
          >
            {/* Visual subtle paper grain lines using a noise gradients simulator */}
            <div className="absolute inset-0 bg-paper-grain pointer-events-none opacity-20" />
            
            {/* Spine Shadows overlay on double page layouts simulation */}
            <div className="absolute inset-y-0 left-1/2 -ml-[1px] w-[2px] bg-black/10 dark:bg-white/5 pointer-events-none hidden md:block" />

            {/* Top header thread metadata */}
            <div className="flex justify-between items-center text-[10px] tracking-widest font-bold uppercase opacity-40 font-title pb-3 border-b border-zinc-900/5">
              <span>{book.title}</span>
              <span className="italic">{activeChapter.title}</span>
            </div>

            {/* Interactive reader viewport content */}
            <div className={`flex-1 flex flex-col justify-center scrollbar-none py-6 ${fontStyles[fontStyle]} pr-1`}>
              <p
                style={{ fontSize: `${fontSize}px` }}
                className={`first-letter:text-4xl first-letter:font-title first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 border-amber-500 leading-relaxed font-serif text-justify ${
                  lineHeight === 'snug' ? 'space-y-2 leading-snug' : lineHeight === 'double' ? 'space-y-6 leading-double' : 'space-y-4 leading-relaxed'
                }`}
              >
                {pages[pageIndex] || 'Buscando manuscritos...'}
              </p>
            </div>

            {/* Left and right clickable arrow buttons directly in the book edges */}
            <button
              onClick={handlePagePrev}
              title="Página Anterior"
              className="absolute left-1 top-1/2 -translate-y-1/2 p-2 hover:bg-black/5 dark:hover:bg-white/5 hover:scale-105 active:scale-95 text-zinc-400 dark:text-zinc-600 rounded-full transition-all cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>
            
            <button
              onClick={handlePageNext}
              title="Próxima Página"
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 hover:bg-black/5 dark:hover:bg-white/5 hover:scale-105 active:scale-95 text-zinc-400 dark:text-zinc-600 rounded-full transition-all cursor-pointer"
            >
              <ChevronRight className="w-8 h-8" />
            </button>

            {/* Bottom Paging coordinates thread */}
            <div className="flex justify-between items-center text-[10px] font-bold uppercase opacity-40 font-mono pt-3 border-t border-zinc-900/5">
              <span>{book.author}</span>
              <span>PÁGINA {pageIndex + 1} DE {pages.length}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Reader styling adjustments drawer */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ y: 150, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 150, opacity: 0 }}
            className={`fixed bottom-0 inset-x-0 z-50 p-6 border-t ${
              theme === 'midnight' ? 'bg-zinc-900 border-zinc-800 text-slate-200' : 'bg-[#f0e7d5] border-amber-900/10 text-zinc-950'
            } rounded-t-2xl shadow-2xl space-y-5`}
          >
            <div className="flex justify-between items-center">
              <h4 className="text-xs uppercase font-bold tracking-wider pl-1 flex items-center gap-1.5 text-amber-500">
                <Settings className="w-4 h-4 text-amber-500" /> Preferências do Leitor
              </h4>
              <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-black/10 rounded-full cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-semibold">
              {/* Theme selectors */}
              <div className="space-y-1.5">
                <div className="text-zinc-500 pl-1">PALETA (ESTILO CARD)</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTheme('paper')}
                    className={`flex-1 py-2 rounded-lg border font-bold ${
                      theme === 'paper' ? 'border-amber-500 bg-white text-zinc-950 font-bold' : 'border-zinc-800/10 bg-white text-zinc-800'
                    }`}
                  >
                    Papel Claro
                  </button>
                  <button
                    onClick={() => setTheme('sepia')}
                    className={`flex-1 py-2 rounded-lg border font-bold bg-[#F3E6D0] text-[#4F3C2B] ${
                      theme === 'sepia' ? 'border-amber-500 font-bold' : 'border-amber-900/10'
                    }`}
                  >
                    Sépia Clássico
                  </button>
                  <button
                    onClick={() => setTheme('midnight')}
                    className={`flex-1 py-2 rounded-lg border font-bold bg-zinc-950 text-slate-300 ${
                      theme === 'midnight' ? 'border-amber-500 font-bold' : 'border-zinc-900'
                    }`}
                  >
                    Meia-Noite
                  </button>
                </div>
              </div>

              {/* Typography Styles selectors */}
              <div className="space-y-1.5">
                <div className="text-zinc-500 pl-1">TIPOGRAFIA</div>
                <div className="flex gap-2 font-mono">
                  <button
                    onClick={() => setFontStyle('serif')}
                    className={`flex-1 py-2 rounded-lg border font-serif ${
                      fontStyle === 'serif' ? 'border-amber-500 bg-black/5' : 'border-transparent'
                    }`}
                  >
                    Editorial
                  </button>
                  <button
                    onClick={() => setFontStyle('sans')}
                    className={`flex-1 py-2 rounded-lg border font-sans ${
                      fontStyle === 'sans' ? 'border-amber-500 bg-black/5' : 'border-transparent'
                    }`}
                  >
                    Moderna
                  </button>
                  <button
                    onClick={() => setFontStyle('mono')}
                    className={`flex-1 py-2 rounded-lg border font-mono ${
                      fontStyle === 'mono' ? 'border-amber-500 bg-black/5' : 'border-transparent'
                    }`}
                  >
                    Espacial
                  </button>
                </div>
              </div>

              {/* Font Size adjustments */}
              <div className="space-y-1.5">
                <div className="text-zinc-500 pl-1">DIMENSÃO DO TEXTO</div>
                <div className="flex gap-3 justify-center items-center">
                  <button
                    onClick={() => setFontSize(Math.max(12, fontSize - 1))}
                    className="w-10 h-10 rounded-full border border-zinc-800/20 hover:bg-black/10 flex items-center justify-center font-bold text-lg select-none cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono text-center min-w-[40px] text-sm font-semibold">{fontSize}px</span>
                  <button
                    onClick={() => setFontSize(Math.min(24, fontSize + 1))}
                    className="w-10 h-10 rounded-full border border-zinc-800/20 hover:bg-black/10 flex items-center justify-center font-bold text-lg select-none cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapters Navigation Drawer Panel */}
      <AnimatePresence>
        {showChapters && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/60 pointer-events-auto">
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className={`w-full max-w-xs h-full p-6 flex flex-col justify-between ${
                theme === 'midnight' ? 'bg-zinc-900 border-l border-zinc-750 text-slate-200' : 'bg-[#fcf8ee] border-l border-amber-900/10 text-zinc-950'
              }`}
            >
              <div className="space-y-5">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs uppercase font-bold tracking-widest pl-1 text-amber-500 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-amber-500" /> Sumário Geral
                  </h4>
                  <button onClick={() => setShowChapters(false)} className="p-1 hover:bg-black/10 rounded-full cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 pr-1 max-h-[75vh] overflow-y-auto scrollbar-none">
                  {book.chapters.map((chap, idx) => {
                    const isCurrent = chapterIndex === idx;
                    return (
                      <button
                        key={chap.id}
                        onClick={() => handleChapterSelect(idx)}
                        className={`w-full text-left p-3 rounded-lg border text-xs font-semibold leading-relaxed transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-md'
                            : 'border-zinc-800/10 hover:border-amber-400/30 hover:bg-black/5 text-current'
                        }`}
                      >
                        {chap.title}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="text-[10px] text-zinc-500 text-center font-bold font-mono py-1 border-t border-zinc-900/5 uppercase">
                Biblioteca Premium Fólio
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bookmarks, Notes, and Annotations Drawer */}
      <AnimatePresence>
        {showBookmarks && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/60 pointer-events-auto">
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className={`w-full max-w-xs h-full p-6 flex flex-col justify-between ${
                theme === 'midnight' ? 'bg-zinc-900 border-l border-zinc-750 text-slate-200' : 'bg-[#fcf8ee] border-l border-amber-900/10 text-zinc-950'
              }`}
            >
              <div className="space-y-6 flex-1 flex flex-col justify-start">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs uppercase font-bold tracking-widest pl-1 text-amber-500 flex items-center gap-1.5">
                    <BookmarkIcon className="w-4 h-4 text-amber-500" /> Notas e Marcadores
                  </h4>
                  <button onClick={() => setShowBookmarks(false)} className="p-1 hover:bg-black/10 rounded-full cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Adding new bookmark annotation text */}
                <div className="space-y-2.5 p-3 bg-black/5 dark:bg-white/5 border border-zinc-900/5 rounded-lg text-xs">
                  <div className="font-bold opacity-60">Criar anotação (Página {pageIndex + 1})</div>
                  <textarea
                    value={bookmarkNote}
                    onChange={(e) => setBookmarkNote(e.target.value)}
                    placeholder="Adicione um insight ou nota autoral para salvar na página..."
                    className="w-full bg-zinc-900/10 dark:bg-zinc-900/50 border border-zinc-800/10 rounded p-2 text-xs text-slate-200 placeholder:text-zinc-600 focus:outline-none resize-none font-reading-body leading-relaxed"
                    rows={3}
                  />
                  <button
                    onClick={toggleBookmarked}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded hover:shadow-lg transition-all text-xs"
                  >
                    {bookmarks.some(b => b.chapterIndex === chapterIndex && b.progressPercent === pageIndex)
                      ? 'Excluir Marcador'
                      : 'Fixar Marcador'}
                  </button>
                </div>

                {/* Displaying Saved Bookmarks */}
                <div className="space-y-3 pr-1 overflow-y-auto flex-1 scrollbar-none">
                  <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 pl-1">Salvos nesta Obra</div>
                  {bookmarks.length === 0 ? (
                    <p className="text-zinc-550 text-xs italic pl-2 py-4">Nenhuma nota guardada ainda.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {bookmarks.map((b) => (
                        <div key={b.id} className="p-3 bg-zinc-950 border border-zinc-900 text-xs text-slate-400 rounded-lg space-y-1">
                          <div className="flex justify-between items-center text-[10px] font-bold text-amber-500 uppercase">
                            <span>Cap. {b.chapterIndex + 1}</span>
                            <span>Pág. {b.progressPercent + 1}</span>
                          </div>
                          {b.note && <p className="font-reading-body leading-relaxed pl-1 italic">"{b.note}"</p>}
                          <div className="pt-1 flex justify-between items-center">
                            <span className="text-[9px] text-zinc-600 font-bold">{new Date(b.createdAt).toLocaleDateString()}</span>
                            <button
                              onClick={async () => {
                                await dbService.deleteBookmark(b.id);
                                setBookmarks(bookmarks.filter(bmark => bmark.id !== b.id));
                              }}
                              className="text-[10px] text-rose-500 hover:underline font-bold"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-[10px] text-zinc-500 text-center font-bold font-mono py-1 border-t border-zinc-900/5 uppercase">
                Biblioteca Premium Notas
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fixed central binding line decoration simulating a real physical crease */}
      <div className="absolute inset-y-0 left-1/2 -ml-[1px] w-[2px] bg-black/5 dark:bg-white/5 pointer-events-none hidden md:block" />
    </div>
  );
}
