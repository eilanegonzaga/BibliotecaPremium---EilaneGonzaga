import React, { useState, useEffect } from 'react';
import { User, Book, Purchase, ReadingProgress } from './types';
import { dbService } from './firebase/dbService';
import { isFirebaseConfigured, auth } from './firebase/config';
import { signOut } from 'firebase/auth';
import Auth from './components/Auth';
import Store from './components/Store';
import Library from './components/Library';
import EbookReader from './components/EbookReader';
import AdminDashboard from './components/AdminDashboard';
import { Compass, Bookmark, ShieldAlert, LogOut, User as UserIcon, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Screen = 'store' | 'library' | 'admin' | 'reader';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeScreen, setActiveScreen] = useState<Screen>('store');
  const [activeReadingBook, setActiveReadingBook] = useState<Book | null>(null);
  
  const [userPurchases, setUserPurchases] = useState<Purchase[]>([]);
  const [userProgresses, setUserProgresses] = useState<ReadingProgress[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  useEffect(() => {
    // 1. Initial Authentication validation (Firebase or Local Mock)
    const checkAuthStatus = async () => {
      if (isFirebaseConfigured) {
        auth.onAuthStateChanged(async (fbUser) => {
          if (fbUser) {
            const profile = await dbService.getUserProfile(fbUser.uid);
            if (profile) {
              setCurrentUser(profile);
              await syncUserMetrics(profile.uid);
            }
          } else {
            setCurrentUser(null);
          }
          setLoadingInitial(false);
        });
      } else {
        // Mock state checking
        const localUser = localStorage.getItem('premium_library_current_user');
        if (localUser) {
          const parsed = JSON.parse(localUser);
          setCurrentUser(parsed);
          await syncUserMetrics(parsed.uid);
        }
        setLoadingInitial(false);
      }
    };

    checkAuthStatus();
  }, []);

  const syncUserMetrics = async (userId: string) => {
    try {
      const purList = await dbService.getPurchases(userId);
      setUserPurchases(purList);

      const progList = await dbService.getAllProgresses(userId);
      setUserProgresses(progList);
    } catch (e) {
      console.error('Error syncing metrics:', e);
    }
  };

  const handleAuthSuccess = async (user: User) => {
    setCurrentUser(user);
    await syncUserMetrics(user.uid);
    setActiveScreen('store');
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured) {
      await signOut(auth);
    } else {
      localStorage.removeItem('premium_library_current_user');
    }
    setCurrentUser(null);
    setUserPurchases([]);
    setUserProgresses([]);
    setActiveReadingBook(null);
    setActiveScreen('store');
  };

  const startReading = (book: Book) => {
    setActiveReadingBook(book);
  };

  const purchasedBookIds = userPurchases.map(p => p.bookId);

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center">
        <div className="relative w-12 h-12 border-2 border-amber-500/15 border-t-amber-400 rounded-full animate-spin" />
        <p className="text-zinc-550 text-xs mt-4 uppercase tracking-widest font-bold">Conectando ao Sanctum...</p>
      </div>
    );
  }

  // Active Reader screen overrides everything for complete immersion
  if (currentUser && activeReadingBook) {
    return (
      <EbookReader
        userId={currentUser.uid}
        book={activeReadingBook}
        onBack={async () => {
          await syncUserMetrics(currentUser.uid); // Refresh shelf progress stats
          setActiveReadingBook(null);
          setActiveScreen('library');
        }}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100 font-sans flex flex-col select-none relative overflow-x-hidden selection:bg-amber-400/20">
      
      {/* Elegantly styled header bar for desktop / profile */}
      <header className="px-6 py-4 border-b border-zinc-900 flex justify-between items-center bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveScreen('store')}>
          <span className="material-symbols-outlined text-amber-500 text-2xl">auto_stories</span>
          <h1 className="font-title text-lg tracking-wide bg-gradient-to-r from-amber-200 to-amber-500 bg-clip-text text-transparent italic font-medium">
            Biblioteca Premium
          </h1>
        </div>

        {currentUser ? (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <img
                src={currentUser.photoURL}
                alt={currentUser.displayName}
                className="w-8 h-8 rounded-full border border-amber-500/30 object-cover shadow-sm"
              />
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-slate-200 flex items-center gap-1 leading-none">
                  {currentUser.displayName}
                  {currentUser.role === 'admin' && (
                    <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono font-bold uppercase py-0.5 px-1.5 rounded">
                      ADMIN
                    </span>
                  )}
                </div>
                <span className="text-[9px] text-zinc-500 font-bold tracking-wider font-mono uppercase">{currentUser.email}</span>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              title="Sair da Biblioteca"
              className="p-2 hover:bg-zinc-900 border border-zinc-900 hover:border-amber-500/10 hover:text-amber-400 text-zinc-500 rounded-lg transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-500">
            Acesso Restrito
          </div>
        )}
      </header>

      {/* Main Core View Area with slide animation transitions */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-6 py-8 pb-28 relative z-10">
        <AnimatePresence mode="wait">
          {!currentUser ? (
            <motion.div
              key="auth"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="min-h-[70vh] flex items-center justify-center"
            >
              <Auth onSuccess={handleAuthSuccess} />
            </motion.div>
          ) : (
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
              className="focus:outline-none"
            >
              {activeScreen === 'store' && (
                <Store
                  userId={currentUser.uid}
                  purchases={userPurchases}
                  purchasedBookIds={purchasedBookIds}
                  progresses={userProgresses}
                  onBookSelected={startReading}
                  onRefreshPurchases={() => syncUserMetrics(currentUser.uid)}
                />
              )}

              {activeScreen === 'library' && (
                <Library
                  userId={currentUser.uid}
                  purchases={userPurchases}
                  onBookSelected={startReading}
                />
              )}

              {activeScreen === 'admin' && currentUser.role === 'admin' && (
                <AdminDashboard userId={currentUser.uid} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating high-end iOS mobile-first tab-navigation menu */}
      {currentUser && (
        <nav className="fixed bottom-6 inset-x-0 mx-auto max-w-[280px] sm:max-w-[340px] z-30">
          <div className="flex items-center justify-around py-3 px-5 bg-zinc-950/85 backdrop-blur-xl border border-zinc-900 rounded-full shadow-2xl shadow-black/80">
            {/* Store Tab button */}
            <button
              onClick={() => setActiveScreen('store')}
              className={`flex flex-col items-center gap-1.5 transition-all cursor-pointer relative ${
                activeScreen === 'store' ? 'text-amber-400 scale-102' : 'text-zinc-650 hover:text-zinc-350'
              }`}
            >
              <Compass className="w-[18px] h-[18px]" />
              <span className="text-[9px] font-bold tracking-widest uppercase">Catálogo</span>
              {activeScreen === 'store' && (
                <motion.span layoutId="nav-dot" className="absolute -bottom-1.5 w-1 h-1 rounded-full bg-amber-400" />
              )}
            </button>

            {/* Library Tab button */}
            <button
              onClick={() => setActiveScreen('library')}
              className={`flex flex-col items-center gap-1.5 transition-all cursor-pointer relative ${
                activeScreen === 'library' ? 'text-amber-400 scale-102' : 'text-zinc-650 hover:text-zinc-350'
              }`}
            >
              <Bookmark className="w-[18px] h-[18px]" />
              <span className="text-[9px] font-bold tracking-widest uppercase">Estante</span>
              {activeScreen === 'library' && (
                <motion.span layoutId="nav-dot" className="absolute -bottom-1.5 w-1 h-1 rounded-full bg-amber-400" />
              )}
            </button>

            {/* Admin Panel Tab button (Shown only if role === admin) */}
            {currentUser.role === 'admin' && (
              <button
                onClick={() => setActiveScreen('admin')}
                className={`flex flex-col items-center gap-1.5 transition-all cursor-pointer relative ${
                  activeScreen === 'admin' ? 'text-amber-400 scale-102' : 'text-zinc-650 hover:text-zinc-350'
                }`}
              >
                <ShieldAlert className="w-[18px] h-[18px]" />
                <span className="text-[9px] font-bold tracking-widest uppercase">Painel</span>
                {activeScreen === 'admin' && (
                  <motion.span layoutId="nav-dot" className="absolute -bottom-1.5 w-1 h-1 rounded-full bg-amber-400" />
                )}
              </button>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
